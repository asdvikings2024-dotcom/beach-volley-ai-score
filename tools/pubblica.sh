#!/bin/bash
# Pubblica MEZZANOTTE sul suo link (sito separato da King of the Court, stesso account Firebase).
# uso: bash tools/pubblica.sh crea       -> crea il sito la prima volta
#      bash tools/pubblica.sh            -> aggiorna e pubblica
#      bash tools/pubblica.sh manut on|off
#      bash tools/pubblica.sh pulisci    -> tiene solo le ultime 3 versioni
set -e
cd "$(dirname "$0")/.."
P=king-of-the-court-d79a7
S=mezzanotte-leggende
D=https://king-of-the-court-d79a7-default-rtdb.europe-west1.firebasedatabase.app
T=$(gcloud auth print-access-token)
case "$1" in
  crea) firebase hosting:sites:create $S --project $P 2>&1 | tail -4 ;;
  manut)
    V=false; [ "$2" = on ] && V=true
    curl -s -X PUT -H "Authorization: Bearer $T" "$D/config/manutenzione_mz.json" -d "$V"; echo " <- manutenzione"
    ;;
  pulisci)
    curl -s -H "Authorization: Bearer $T" "https://firebasehosting.googleapis.com/v1beta1/sites/$S/versions?pageSize=100" > /tmp/vmz.json
    python3 - "$T" <<'E'
import json,sys,urllib.request
T=sys.argv[1]
v=[x for x in json.load(open('/tmp/vmz.json')).get('versions',[]) if x.get('status')=='FINALIZED']
v.sort(key=lambda x:x.get('createTime',''),reverse=True)
for x in v[3:]:
  r=urllib.request.Request('https://firebasehosting.googleapis.com/v1beta1/'+x['name'],method='DELETE',headers={'Authorization':'Bearer '+T})
  try: urllib.request.urlopen(r); print('cancellata',x['name'].split('/')[-1])
  except Exception as e: print('errore',x['name'].split('/')[-1],e)
print('tenute',len(v[:3]))
E
    ;;
  *)
    git fetch -q --depth 1 origin mezzanotte && git reset -q --hard FETCH_HEAD && git reflog expire --expire=now --all && git gc -q --prune=now; git log --oneline -1
    firebase deploy --only hosting --project $P 2>&1 | tail -3
    ;;
esac
