#!/bin/bash
# Pubblica il gioco sullo stesso link di sempre.
# uso: bash tools/pubblica.sh            -> aggiorna e pubblica
#      bash tools/pubblica.sh manut on   -> mostra "IN MANUTENZIONE" a tutti
#      bash tools/pubblica.sh manut off  -> toglie la manutenzione
#      bash tools/pubblica.sh pulisci    -> cancella le vecchie versioni pubblicate (tiene le ultime 3)
set -e
cd "$(dirname "$0")/.."
P=king-of-the-court-d79a7
D=https://king-of-the-court-d79a7-default-rtdb.europe-west1.firebasedatabase.app
T=$(gcloud auth print-access-token)
case "$1" in
  manut)
    V=false; [ "$2" = on ] && V=true
    curl -s -X PUT -H "Authorization: Bearer $T" "$D/config/manutenzione.json" -d "$V"; echo " <- manutenzione"
    ;;
  pulisci)
    curl -s -H "Authorization: Bearer $T" "https://firebasehosting.googleapis.com/v1beta1/sites/$P/versions?pageSize=100" > /tmp/v.json
    python3 - "$T" <<'E'
import json,sys,urllib.request
T=sys.argv[1]
v=[x for x in json.load(open('/tmp/v.json')).get('versions',[]) if x.get('status')=='FINALIZED']
v.sort(key=lambda x:x.get('createTime',''),reverse=True)
for x in v[3:]:
  r=urllib.request.Request('https://firebasehosting.googleapis.com/v1beta1/'+x['name'],method='DELETE',headers={'Authorization':'Bearer '+T})
  try: urllib.request.urlopen(r); print('cancellata',x['name'].split('/')[-1])
  except Exception as e: print('errore',x['name'].split('/')[-1],e)
print('tenute',len(v[:3]))
E
    ;;
  *)
    git fetch -q --depth 1 origin king-of-the-court && git reset -q --hard FETCH_HEAD && git reflog expire --expire=now --all && git gc -q --prune=now; git log --oneline -1   # solo l'ultima versione: il disco di Cloud Shell non si riempie
    curl -s -X PUT -H "Authorization: Bearer $T" "$D/.settings/rules.json" --data-binary @database.rules.json; echo " <- regole"
    firebase deploy --only hosting,firestore:rules --project $P 2>&1 | tail -3
    ;;
esac
