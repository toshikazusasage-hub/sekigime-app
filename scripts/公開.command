#!/bin/bash
# コミット済みの app/ を GitHub Pages（gh-pages ブランチ）に公開する。ダブルクリックで実行
cd "$(dirname "$0")/.." || exit 1
if [ -n "$(git status --porcelain)" ]; then echo "コミットしていない変更がある。先にコミットする"; exit 1; fi
S=$(git subtree split --prefix app main) || exit 1
git push origin main && git push origin "$S:refs/heads/gh-pages" || { echo "公開に失敗した"; exit 1; }
echo "公開した: https://toshikazusasage-hub.github.io/sekigime-app/"
