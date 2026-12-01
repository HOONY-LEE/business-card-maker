#!/bin/bash
# 더블클릭하면 명함 생성기를 브라우저에서 엽니다.
cd "$(dirname "$0")"
(sleep 1 && open "http://localhost:5173") &
python3 serve.py 5173
