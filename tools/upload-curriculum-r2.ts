import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {AwsClient} from "aws4fetch";

type Entry={key:string;localPath:string;sha256:string;bytes:number;contentType:string};
async function main(){
 const dryRun=process.argv.includes("--dry-run");
 const entries=JSON.parse(await readFile(path.join(process.cwd(),".release/hanyu-upload-map.json"),"utf8")) as Entry[];
 if(dryRun){
  let bytes=0;
  for(const entry of entries){const data=await readFile(entry.localPath);if(data.length!==entry.bytes||createHash("sha256").update(data).digest("hex")!==entry.sha256)throw Error(`local digest mismatch ${entry.key}`);bytes+=data.length;}
  console.log(JSON.stringify({mode:"dry-run",objects:entries.length,bytes,networkRequests:0},null,2));
  return;
 }
 const accountId=process.env.R2_ACCOUNT_ID,accessKeyId=process.env.R2_ACCESS_KEY_ID,secretAccessKey=process.env.R2_SECRET_ACCESS_KEY,bucket=process.env.R2_BUCKET;
 if(!accountId||!accessKeyId||!secretAccessKey||!bucket)throw Error("Missing R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, or R2_BUCKET");
 const endpoint=`https://${accountId}.r2.cloudflarestorage.com`,client=new AwsClient({accessKeyId,secretAccessKey,service:"s3",region:"auto"});
 let uploaded=0,skipped=0,totalBytes=0;
 async function one(entry:Entry){
  const url=`${endpoint}/${bucket}/${entry.key.split("/").map(encodeURIComponent).join("/")}`;
  const head=await client.fetch(url,{method:"HEAD"});
  if(head.ok&&head.headers.get("x-amz-meta-sha256")===entry.sha256){skipped++;return;}
  const body=await readFile(entry.localPath);
  if(body.length!==entry.bytes||createHash("sha256").update(body).digest("hex")!==entry.sha256)throw Error(`local digest mismatch ${entry.key}`);
  const res=await client.fetch(url,{method:"PUT",body,headers:{"Content-Type":entry.contentType,"Cache-Control":"public, max-age=31536000, immutable","x-amz-meta-sha256":entry.sha256}});
  if(!res.ok)throw Error(`upload failed ${entry.key}: ${res.status}`);
  uploaded++;totalBytes+=entry.bytes;
 }
 for(let i=0;i<entries.length;i+=4){await Promise.all(entries.slice(i,i+4).map(one));if((i/4)%25===0)process.stderr.write(`progress ${Math.min(i+4,entries.length)}/${entries.length}\n`);}
 console.log(JSON.stringify({mode:"upload",objects:entries.length,uploaded,skipped,bytes:totalBytes},null,2));
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
