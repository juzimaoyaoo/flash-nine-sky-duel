from pathlib import Path as P
import os,sys,subprocess,hashlib,shutil
root=P(__file__).resolve().parent
def call(*args):subprocess.run(args,cwd=root/'takes',check=True)
call('node','select.cjs')
call(sys.executable,'-B','make.py')
call('node','drive.cjs')
call(sys.executable,'-B','review/check.py')
call('node','review/photo.cjs')
page=root/'takes/Photo-Finish.html'
assert hashlib.sha256(page.read_bytes()).hexdigest()=='a519ba04506a6351d6303c7ce90fa43dd58456c4c3231b26ca0ca4cd5d1912e6'
dest=root/'game/takes/Photo-Finish.html'
dest.parent.mkdir(exist_ok=True)
shutil.copyfile(page,dest)
print('PASS Photo Finish')
