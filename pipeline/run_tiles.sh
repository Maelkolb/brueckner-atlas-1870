PY="../.venv/Scripts/python.exe -W ignore"; A=11.25,50.29,12.305,51.01
$PY 15_cover.py && $PY 16_paint.py prepare
for z in 8 9 10 11 12 13; do $PY 16_paint.py $z $A; done
$PY 16_paint.py 14 11.89,50.765,12.285,51.005; $PY 16_paint.py 14 11.40,50.355,12.085,50.765
$PY 24_dem_tiles.py
