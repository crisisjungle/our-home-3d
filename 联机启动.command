#!/bin/zsh
# 终端窗口即本次房间的生命周期，关掉窗口将终止进程。
cd -- "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
    print -r -- "没有找到 Node.js。双击 我们的家.html 仍可单人体验。"
    read -r "response?按回车键退出。"
    exit 1
fi
exec node ./server.cjs --open
