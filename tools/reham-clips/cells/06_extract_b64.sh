%%bash
IDS="q-teaching-09 q-teaching-10 q-teaching-11 q-scholarship-01 q-scholarship-02 q-scholarship-03 q-scholarship-04 q-scholarship-05 q-scholarship-06 q-scholarship-07 q-scholarship-08 q-scholarship-09 q-scholarship-10 q-scholarship-11 q-university-01 q-university-02 q-university-03 q-university-04 q-university-05 q-university-06 q-university-07 q-university-08 q-university-09 q-university-10 q-university-11 q-ielts-01 q-ielts-02 q-ielts-03 q-ielts-04 q-ielts-05 q-ielts-06 q-ielts-07 q-ielts-08 q-ielts-09 q-ielts-10 q-ielts-11 followup-1 followup-2 followup-3 followup-4 followup-5 repeat-prompt"
if [ ! -s /tmp/xman ]; then
  : > /tmp/xman
  for id in $IDS; do
    f=/content/final/$id.mp4
    [ -s "$f" ] || { echo "MISSING $id"; continue; }
    d=/tmp/xp_$id; mkdir -p $d; rm -f $d/p*
    split -b 224643 -d "$f" $d/p
    n=$(ls $d/p* | wc -l)
    i=0
    while [ $i -lt $n ]; do echo "$id $i" >> /tmp/xman; i=$((i+1)); done
  done
  echo 0 > /tmp/xidx
fi
total=$(wc -l < /tmp/xman)
idx=$(cat /tmp/xidx)
if [ "$idx" -ge "$total" ]; then echo "XDONE total=$total"; exit 0; fi
line=$(sed -n "$((idx+1))p" /tmp/xman)
id=${line% *}; pn=${line#* }
p=$(printf "/tmp/xp_%s/p%02d" "$id" "$pn")
echo "PARTBEGIN $id $pn of $total"
base64 -w0 "$p"
echo
echo "PARTEND $id $pn"
echo $((idx+1)) > /tmp/xidx
