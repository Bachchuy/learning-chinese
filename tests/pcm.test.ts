import test from "node:test";
import assert from "node:assert/strict";
import {encodeWav,waveform} from "../src/core/curriculum/pcm";
test("PCM WAV headers, rate, length and signed quantization are exact",()=>{const x=new Float32Array([-1,-.5,0,.5,1]);const b=encodeWav(x,48000),v=new DataView(b);assert.equal(b.byteLength,54);assert.equal(v.getUint32(24,true),48000);assert.equal(v.getUint16(20,true),1);assert.equal(v.getUint16(22,true),1);assert.equal(v.getUint32(40,true),10);assert.equal(v.getInt16(44,true),-32768);assert.equal(v.getInt16(52,true),32767);assert.equal(v.getInt16(48,true),0);});
test("PCM rejects invalid parameters and nonfinite values; waveform preserves peaks",()=>{assert.throws(()=>encodeWav(new Float32Array([NaN]),48000));assert.throws(()=>encodeWav(new Float32Array(9*8000),8000));assert.deepEqual(waveform(new Float32Array([-.5,.7]),1),[{low:-.5,high:Math.fround(.7)}]);});
