%%bash
mkdir -p /content/final
for id in q-teaching-09 q-teaching-10 q-teaching-11 q-scholarship-01 q-scholarship-02 q-scholarship-03 q-scholarship-04 q-scholarship-05 q-scholarship-06 q-scholarship-07 q-scholarship-08 q-scholarship-09 q-scholarship-10 q-scholarship-11 q-university-01 q-university-02 q-university-03 q-university-04 q-university-05 q-university-06 q-university-07 q-university-08 q-university-09 q-university-10 q-university-11 q-ielts-01 q-ielts-02 q-ielts-03 q-ielts-04 q-ielts-05 q-ielts-06 q-ielts-07 q-ielts-08 q-ielts-09 q-ielts-10 q-ielts-11 followup-1 followup-2 followup-3 followup-4 followup-5 repeat-prompt; do
  f=$(ls /content/batch/$id/*.mp4 2>/dev/null | head -1)
  [ -z "$f" ] && { echo "NOVIDEO $id"; continue; }
  [ -s /content/final/$id.mp4 ] && { echo "SKIP $id"; continue; }
  /content/v/bin/python /content/post768.py "$f" /content/face.jpg /content/final/$id.mp4 2>&1 | tail -1
done
rm -f /tmp/xman /tmp/xidx
ls /content/final | wc -l
echo POSTDONE
