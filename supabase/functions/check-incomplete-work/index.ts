const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-cron-secret",
};

function b64url(value: Uint8Array | string) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function pemBytes(pem: string) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  return Uint8Array.from(atob(body), c => c.charCodeAt(0));
}

async function firebaseAccessToken(account: any) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = header + "." + claim;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemBytes(account.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  ));
  const assertion = unsigned + "." + b64url(signature);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error("Google OAuth token alınamadı: " + JSON.stringify(result));
  return result.access_token as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });

  const expected = Deno.env.get("CHECK_INCOMPLETE_CRON_SECRET") || "";
  if (!expected || req.headers.get("x-cron-secret") !== expected) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: cors });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY") || "";
    const accountRaw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON") || "";
    if (!serviceKey || !accountRaw) throw new Error("Supabase service key veya Firebase service account secret eksik.");

    const account = JSON.parse(accountRaw);
    const projectId = account.project_id;
    if (projectId !== "celik-ticaret-f752b") throw new Error("Firebase service account yanlış projeye ait.");

    const headers = { apikey: serviceKey, Authorization: "Bearer " + serviceKey };
    const stateResponse = await fetch(supabaseUrl + "/rest/v1/shared_app_state?id=eq.main&select=payload", { headers });
    if (!stateResponse.ok) throw new Error("Bulut kayıtları okunamadı: " + await stateResponse.text());
    const stateRows = await stateResponse.json();
    const db = stateRows?.[0]?.payload;
    if (!db || typeof db !== "object") {
      return Response.json({ ok: true, reason: "Henüz geçerli uygulama verisi yok.", sent: 0 }, { headers: cors });
    }

    // Notify registered phones once a verified GitHub APK release is available.
    // The public version manifest alone is not enough: require the matching release asset.
    const manifestResponse = await fetch("https://raw.githubusercontent.com/tayfun9345-stack/celik-ticaret-android/main/www/version.json?ts=" + Date.now(), { headers: { "Cache-Control": "no-cache" } });
    if (manifestResponse.ok) {
      const manifest = await manifestResponse.json();
      const releaseVersion = String(manifest?.version || "");
      const releaseFile = String(manifest?.apkFileName || "");
      const releaseUrl = String(manifest?.apkUrl || "");
      if (/^\d+\.\d+\.\d+$/.test(releaseVersion) && releaseFile === "Celik-Ticaret-" + releaseVersion + ".apk" &&
          releaseUrl === "https://github.com/tayfun9345-stack/celik-ticaret-android/releases/download/v" + releaseVersion + "/" + releaseFile) {
        const releaseCheck = await fetch("https://api.github.com/repos/tayfun9345-stack/celik-ticaret-android/releases/tags/v" + releaseVersion, { headers: { Accept: "application/vnd.github+json" } });
        if (releaseCheck.ok) {
          const release = await releaseCheck.json();
          const assetReady = Array.isArray(release.assets) && release.assets.some((asset: any) =>
            asset.name === releaseFile && asset.state === "uploaded" && Number(asset.size) > 25000 && asset.browser_download_url === releaseUrl
          );
          const updateEventKey = "app-update-release:" + releaseVersion;
          if (assetReady) {
            const updateEventCheck = await fetch(supabaseUrl + "/rest/v1/push_notification_events?event_key=eq." + encodeURIComponent(updateEventKey) + "&select=id", { headers });
            if (!updateEventCheck.ok) throw new Error("Güncelleme bildirimi geçmişi kontrol edilemedi.");
            if (!(await updateEventCheck.json()).length) {
              const updateTokenResponse = await fetch(supabaseUrl + "/rest/v1/device_push_tokens?select=token", { headers });
              if (!updateTokenResponse.ok) throw new Error("Güncelleme bildirimi cihazları okunamadı.");
              const updateTokens = (await updateTokenResponse.json()).map((row: any) => row.token).filter(Boolean);
              if (updateTokens.length) {
                const updateAccessToken = await firebaseAccessToken(account);
                let updateSent = 0;
                for (const token of updateTokens) {
                  const response = await fetch("https://fcm.googleapis.com/v1/projects/" + projectId + "/messages:send", {
                    method: "POST",
                    headers: { Authorization: "Bearer " + updateAccessToken, "Content-Type": "application/json" },
                    body: JSON.stringify({ message: {
                      token,
                      notification: {
                        title: "🎉 Çelik Ticaret için yeni güncelleme hazır!",
                        body: "Merhaba! 😊 Çelik Ticaret uygulamasının " + releaseVersion + " sürümü yayınlandı. Yenilikleri görmek için bildirime dokunup güncelleme kontrolünü açabilirsiniz. Kolay gelsin!",
                      },
                      data: { route: "update", kind: "app-update", version: releaseVersion, apkUrl: releaseUrl },
                      android: { priority: "HIGH", notification: { channel_id: "celik-ticaret-corporate-v1", sound: "celik_ticaret_notification" } },
                    } }),
                  });
                  if (response.ok) updateSent++;
                  else console.error("app-update FCM send failed:", (await response.text()).slice(0, 300));
                }
                if (updateSent > 0) {
                  const eventInsert = await fetch(supabaseUrl + "/rest/v1/push_notification_events", {
                    method: "POST",
                    headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" },
                    body: JSON.stringify({
                      event_key: updateEventKey,
                      event_date: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()),
                      category: "app-update-release",
                      payload: { version: releaseVersion, apk_file: releaseFile, sent_devices: updateSent },
                    }),
                  });
                  if (!eventInsert.ok) throw new Error("Güncelleme bildirimi gönderildi ancak geçmişe kaydedilemedi: " + await eventInsert.text());
                }
              }
            }
          }
        }
      }
    }

    const date = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date());
    const localTime = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).format(new Date());
    // Annual-leave ending reminders: send once, two calendar days before the end date.
    // Keep this independent from attendance so leave reminders still work if attendance is empty.
    const leaveRecords = Array.isArray(db.leaves) ? db.leaves : [];
    const dueLeaves = leaveRecords.filter((leave: any) => {
      if (leave?.type !== "Yıllık izin" || typeof leave?.to !== "string") return false;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(leave.to)) return false;
      const endDate = new Date(leave.to + "T00:00:00Z");
      const todayDate = new Date(date + "T00:00:00Z");
      if (Number.isNaN(endDate.getTime()) || Number.isNaN(todayDate.getTime())) return false;
      const daysUntilEnd = Math.round((endDate.getTime() - todayDate.getTime()) / 86400000);
      return daysUntilEnd === 2;
    });

    if (dueLeaves.length && localTime >= "10:00" && localTime <= "19:30") {
      const leaveTokenResponse = await fetch(supabaseUrl + "/rest/v1/device_push_tokens?select=token", { headers });
      if (!leaveTokenResponse.ok) throw new Error("İzin hatırlatması için cihaz kayıtları okunamadı: " + await leaveTokenResponse.text());
      const leaveTokens = (await leaveTokenResponse.json()).map((row: any) => row.token).filter(Boolean);
      if (leaveTokens.length) {
        const leaveAccessToken = await firebaseAccessToken(account);
        for (const leave of dueLeaves) {
          const leaveId = String(leave.id ?? (String(leave.personId ?? "") + ":" + leave.to + ":" + String(leave.name ?? "")));
          const leaveEventKey = date + ":annual-leave-ending:" + leaveId;
          const leaveExistsResponse = await fetch(
            supabaseUrl + "/rest/v1/push_notification_events?event_key=eq." + encodeURIComponent(leaveEventKey) + "&select=id",
            { headers },
          );
          if (!leaveExistsResponse.ok) throw new Error("Yıllık izin bildirim geçmişi kontrol edilemedi.");
          if ((await leaveExistsResponse.json()).length) continue;

          const employeeName = String(leave.name || "Personel arkadaşımız");
          const [year, month, day] = leave.to.split("-");
          const endDateText = day + "." + month + "." + year;
          const title = "🌿 Küçük Bir Hatırlatma";
          const body = "Merhaba! 😊 " + employeeName + " arkadaşımızın yıllık izninin bitmesine 2 gün kaldı. İzin bitiş tarihi " + endDateText + ". Güzel bir dinlenme sürecinin ardından kendisini yeniden aramızda görmek dileğiyle. Şimdiden kolay gelsin!";
          let leaveSent = 0;
          const leaveFailures: string[] = [];
          for (const token of leaveTokens) {
            const response = await fetch("https://fcm.googleapis.com/v1/projects/" + projectId + "/messages:send", {
              method: "POST",
              headers: { Authorization: "Bearer " + leaveAccessToken, "Content-Type": "application/json" },
              body: JSON.stringify({
                message: {
                  token,
                  notification: { title, body },
                  data: { route: "attendance", kind: "annual-leave-ending", leaveId, endDate: leave.to },
                  android: { priority: "HIGH", notification: { channel_id: "celik-ticaret-corporate-v1", sound: "celik_ticaret_notification" } },
                },
              }),
            });
            if (response.ok) leaveSent++;
            else leaveFailures.push((await response.text()).slice(0, 300));
          }
          if (leaveSent > 0) {
            const eventInsert = await fetch(supabaseUrl + "/rest/v1/push_notification_events", {
              method: "POST",
              headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" },
              body: JSON.stringify({
                event_key: leaveEventKey,
                event_date: date,
                category: "annual-leave-ending",
                payload: { leave_id: leave.id ?? null, person_id: leave.personId ?? null, employee_name: employeeName, leave_end_date: leave.to, sent_devices: leaveSent },
              }),
            });
            if (!eventInsert.ok) throw new Error("Yıllık izin bildirimi gönderildi ancak geçmişe kaydedilemedi: " + await eventInsert.text());
          } else if (leaveFailures.length) {
            console.error("annual-leave-ending FCM failures:", leaveFailures.slice(0, 3));
          }
        }
      }
    }

    if (localTime < "10:00" || localTime > "19:30") {
      return Response.json({ ok: true, reason: "Kontrol bildirim saat aralığı dışında.", sent: 0 }, { headers: cors });
    }

    const record = (db.attendance || {})[date] || {};
    const rows = record.rows || {};
    const accounted = new Set(["Geldi", "İzinli", "Yıllık izin", "Ücretsiz izin", "Raporlu", "Resmî Tatil", "İşten ayrıldı"]);
    const missing = (Array.isArray(db.people) ? db.people : []).filter((person: any) => {
      if (person.active === false) return false;
      const status = rows[String(person.id)]?.status || rows[person.id]?.status || "";
      return !accounted.has(status);
    });
    const morningWindow = localTime >= "10:00" && localTime < "10:15";
    if (!missing.length && !morningWindow) {
      return Response.json({ ok: true, reason: "Eksik yoklama bulunamadı.", sent: 0 }, { headers: cors });
    }

    const tokenResponse = await fetch(supabaseUrl + "/rest/v1/device_push_tokens?select=token", { headers });
    if (!tokenResponse.ok) throw new Error("Cihaz bildirim kayıtları okunamadı: " + await tokenResponse.text());
    const tokens = (await tokenResponse.json()).map((row: any) => row.token).filter(Boolean);
    if (!tokens.length) {
      return Response.json({ ok: true, reason: "Kayıtlı bildirim cihazı yok.", missing: missing.length, sent: 0 }, { headers: cors });
    }

    const bucket = Math.floor((Number(localTime.slice(0, 2)) * 60 + Number(localTime.slice(3, 5))) / 180);
    const ids = missing.map((p: any) => String(p.id)).sort().join(",");
    const eventKey = morningWindow
      ? date + ":attendance-morning"
      : date + ":attendance:" + bucket + ":" + ids;
    const existsResponse = await fetch(
      supabaseUrl + "/rest/v1/push_notification_events?event_key=eq." + encodeURIComponent(eventKey) + "&select=id",
      { headers },
    );
    if (!existsResponse.ok) throw new Error("Bildirim geçmişi kontrol edilemedi.");
    if ((await existsResponse.json()).length) {
      return Response.json({ ok: true, reason: "Bu eksik listesi için bu kontrol aralığında bildirim zaten gönderildi.", missing: missing.length, sent: 0 }, { headers: cors });
    }

    const accessToken = await firebaseAccessToken(account);
    const names = missing.slice(0, 8).map((p: any) => p.name).join(", ");
    const missingText = missing.length > 8
      ? names + " ve " + (missing.length - 8) + " personelin yoklaması eksik."
      : missing.length + " personelin yoklaması eksik: " + names;
    const title = morningWindow ? "☀️ Günaydın, Çelik Ticaret!" : "📋 Küçük Bir Hatırlatma";
    const body = morningWindow
      ? (missing.length
        ? "Yeni bir gün, güzel bir başlangıç! Haydi arkadaşlar, günlük yoklamamızı tamamlayalım. " + missingText
        : "Yeni bir gün, güzel bir başlangıç! Haydi arkadaşlar, günlük yoklamamızı tamamlayalım. Hepinize kolay gelsin. 😊")
      : (missing.length
        ? "Bugünkü yoklamada henüz işlem yapılmamış personel arkadaşlarımız var. " + missingText + " Müsait olduğunuzda yoklamayı tamamlayalım. 😊"
        : "Harika! Bugünün yoklaması tamamlandı. Emeğinize sağlık! 😊");
    let sent = 0;
    const failures: string[] = [];
    for (const token of tokens) {
      const response = await fetch("https://fcm.googleapis.com/v1/projects/" + projectId + "/messages:send", {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            token,
            notification: { title, body },
            data: { route: "attendance", kind: "incomplete-attendance", date },
            android: { priority: "HIGH", notification: { channel_id: "celik-ticaret-corporate-v1", sound: "celik_ticaret_notification" } },
          },
        }),
      });
      if (response.ok) sent++;
      else failures.push((await response.text()).slice(0, 300));
    }
    if (sent > 0) {
      await fetch(supabaseUrl + "/rest/v1/push_notification_events", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({
          event_key: eventKey,
          event_date: date,
          category: "attendance-incomplete",
          payload: { missing_person_ids: missing.map((p: any) => p.id), sent_devices: sent },
        }),
      });
    }
    return Response.json({ ok: sent > 0, missing: missing.length, sent, failures: failures.slice(0, 3) }, { headers: cors });
  } catch (error) {
    console.error("check-incomplete-work:", error);
    return Response.json({ error: String(error) }, { status: 500, headers: cors });
  }
});
