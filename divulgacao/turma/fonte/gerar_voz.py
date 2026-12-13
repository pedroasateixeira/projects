# Gera a voz-guia (sintética) com Kokoro. Troque por uma gravação real quando tiver.
from kokoro_onnx import Kokoro
import soundfile as sf, numpy as np, json
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
L=json.load(open('lines.json'))
for i,l in enumerate(L,1):
    s,sr=k.create(l['text'],voice='pf_dora',speed=1.1,lang='pt-br'); sf.write(f'l{i}.wav',np.asarray(s,dtype=np.float32),sr)
