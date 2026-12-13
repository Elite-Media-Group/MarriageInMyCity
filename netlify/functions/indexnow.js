// Manual operator endpoint only. Never called by the build, forms or a preview.
// The public key proves host control. Keep the separate operator token server-side.
import { timingSafeEqual } from 'node:crypto'
const HOST = "marriageinmycity.com";
const KEY = process.env.INDEXNOW_KEY || "40653ca279e4493baec2a4873bcff038";
const KEY_LOCATION =
  process.env.INDEXNOW_KEY_LOCATION ||
  `https://${HOST}/${KEY}.txt`;

export async function handler(event) {
  const headers = {"Content-Type":"application/json","Cache-Control":"no-store"}
  const token=process.env.MIMC_INDEXNOW_TOKEN
  if(process.env.CONTEXT!=='production'||process.env.MIMC_ENABLE_INDEXNOW!=='true'||!token||token.length<32){
    return {statusCode:404,headers,body:'{}'}
  }
  const auth=Buffer.from(event.headers?.authorization||'')
  const expected=Buffer.from('Bearer '+token)
  if(auth.length!==expected.length||!timingSafeEqual(auth,expected)){
    return {statusCode:403,headers,body:'{}'}
  }
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed. Use POST." })
    };
  }

  let urlList = [];
  try {
    const payload = JSON.parse(event.body || "{}");
    if (Array.isArray(payload.urls)) urlList = payload.urls;
    else if (typeof payload.url === "string") urlList = [payload.url];
  } catch (err) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "Invalid JSON body." })
    };
  }

  // Only exact clean canonical URLs on the live sitemap may be submitted.
  if(!urlList.length || urlList.length>10000 || !urlList.every(u=>
      typeof u==='string' && /^https:\/\/marriageinmycity\.com\/[a-z0-9-]*$/.test(u))){
    return {statusCode:400,headers,body:'{}'}
  }
  try {
    const map=await fetch("https://"+HOST+"/sitemap.xml",{redirect:'error',signal:AbortSignal.timeout(5000)})
    if(!map.ok)throw Error()
    const entries=new Set([... (await map.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]))
    urlList=[...new Set(urlList)]
    if(!urlList.every(u=>entries.has(u)))return {statusCode:400,headers,body:'{}'}
  }catch{return {statusCode:503,headers,body:'{}'}}

  const body = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList
  };

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body)
    });
    const text = await res.text();
    return {
      statusCode: res.ok ? 200 : 502,
      headers,
      body: JSON.stringify({
        submitted: res.ok ? urlList.length : 0,
        indexNowStatus: res.status,
        indexNowResponse: text || null
      })
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({
        error: "Failed to reach IndexNow API.",
        detail: String(err && err.message ? err.message : err)
      })
    };
  }
}
