// The planner is device-only. Decline requests without parsing or reflecting account data.
export async function handler() {
  return {
    statusCode: 503,
    headers: {"Content-Type":"application/json","Cache-Control":"no-store"},
    body: JSON.stringify({ok:false,message:"Sign-in and syncing are unavailable."})
  }
}
