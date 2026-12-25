import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {verifiedReadingAudio} from "../src/core/curriculum/reading-karaoke";
import {loadHanyuReleaseLesson,lessonRoute} from "../src/core/curriculum/hanyu-release";

const root=path.join(process.cwd(),"src/core/curriculum/hanyu-data");
type CatalogEntry={volume:number;lesson:number;lessonKey:string};
type MediaTrack={sha256:string;bytes:number;key:string};
type MediaManifest={tracks:Record<string,MediaTrack>;clips:Record<string,Record<string,{kind:string;key:string;sha256:string;bytes:number}>>};
const read=async<T>(p:string):Promise<T>=>JSON.parse(await readFile(path.join(root,p),"utf8")) as T;

test("release dataset contains 76 lessons and their media manifest covers approved assets",async()=>{
 const catalog=await read<CatalogEntry[]>("catalog.json"),manifest=await read<MediaManifest>("media-manifest.json");
 assert.equal(catalog.length,76);assert.equal(Object.keys(manifest.tracks).length,76);
 const clips=Object.values(manifest.clips).reduce((n,x)=>n+Object.keys(x).length,0);assert.equal(clips,937);
 assert.equal(lessonRoute(2,29),"/learn/hanyu/v/2/29");
 for(const x of catalog)assert.ok(manifest.tracks[`v${x.volume}-l${x.lesson}`]);
});
test("every public lesson passes schema identity and sidecar source binding",async()=>{
 const manifest=await read<MediaManifest>("media-manifest.json");
 for(const x of await read<CatalogEntry[]>("catalog.json")){
  const tag=`v${x.volume}-l${x.lesson}`,packed=await read<{lesson:{lessonKey:string;blocks:unknown[]};sidecar:{lessonKey:string;sourceSha256:string};approvedCorrectionIds:string[]}>(`lessons/${tag}.json`),track=manifest.tracks[tag];
  assert.equal(packed.lesson.lessonKey,x.lessonKey);assert.equal(packed.sidecar.lessonKey,x.lessonKey);assert.equal(packed.sidecar.sourceSha256,track.sha256);
  assert.ok(packed.lesson.blocks.length>0);assert.equal(typeof packed.approvedCorrectionIds.length,"number");
 }
});
test("verifiedReadingAudio fails closed when the track digest is stale",async()=>{
 const packed=await read<{lesson:Parameters<typeof verifiedReadingAudio>[0];sidecar:unknown}>("lessons/v1-l11.json"),track=(await read<MediaManifest>("media-manifest.json")).tracks["v1-l11"];
 assert.equal(verifiedReadingAudio(packed.lesson,"https://media.example.com/audio.mp3","0".repeat(64),packed.sidecar),undefined);
 const good=verifiedReadingAudio(packed.lesson,"https://media.example.com/track.mp3",track.sha256,packed.sidecar);
 assert.ok(good);assert.equal(good.verified,true);
});
test("approved V79 corrections are present in the unified public dataset and loader resolves media URLs",async()=>{
 for(const tag of ["v1-l11","v2-l26","v2-l29","v3-l10","v4-l14","v4-l19","v5-l10"]){
  const packed=await read<{approvedCorrectionIds:string[]}>(`lessons/${tag}.json`);assert.ok(packed.approvedCorrectionIds.length>0,tag);
 }
 const loaded=await loadHanyuReleaseLesson(1,11,"https://media.example.com");
 assert.ok(loaded);assert.equal(loaded.lesson.lessonKey,"hanyu/v1/l11");assert.ok(loaded.clips && Object.keys(loaded.clips).length>0);
 assert.ok(loaded.audio?.src.startsWith("https://media.example.com/audio/hanyu/v1/l11.mp3"));
});

test("every approved clip is published as an MP3 object with a sha256 digest",async()=>{
 const manifest=await read<MediaManifest>("media-manifest.json");
 let count=0;
 for(const [tag,clips] of Object.entries(manifest.clips))for(const [id,clip] of Object.entries(clips)){
  count++;assert.equal(clip.key,`clips/hanyu/${tag}/${id}.mp3`);assert.match(clip.sha256,/^[a-f0-9]{64}$/);
 }
 assert.equal(count,937);
});
