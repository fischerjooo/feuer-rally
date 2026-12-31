# Offline synthetic spoken calls only. No external files or runtime speech service.
import base64,json,subprocess
calls={}
for name in [d+' '+g for d in ('left','right') for g in ('hairpin','two','three','four','five')]+['crest','gravel','paved']:
 speech=subprocess.check_output(['ffmpeg','-loglevel','error','-f','lavfi','-i','flite=voice=rms:text='+name,'-af','silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-47dB:start_silence=0.04,areverse,atempo=1.12,highpass=f=170','-ar','16000','-f','mulaw','-'])
 print(name,len(speech)/16000)
 calls[name]=base64.b64encode(speech).decode()
open('calls.js','w').write('// Generated with voice25.py using local CMU Flite RMS speech synthesis.\nexport default '+json.dumps(calls,indent=1)+'\n')
