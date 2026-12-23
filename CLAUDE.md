# 席決めアプリ（iPhone 用 Web アプリ）

忘年会などの宴会の席を、番号くじで決める。幹事の iPhone 1台を回し、1人ずつボタンを押すと番号が出る。名前は登録しない。20人以下を想定。設計は `docs/設計.md`。

## フォルダ
| パス | 内容 |
|---|---|
| `app/` | 公開するファイル一式 |
| `app/js/logic.js` | くじ・番号の読み取り（画面に依存しない） |
| `app/js/store.js` | 端末内への保存 |
| `app/js/app.js` | 画面（準備・くじ・一覧） |
| `scripts/` | テスト・ローカル確認・アイコン作成 |

## 手順
- Mac で確認: `scripts/ローカル確認.command` をダブルクリック → http://localhost:8010
- くじのテスト: `node scripts/test_logic.js`
- ファイルを変えたら `app/sw.js` の `VERSION` を上げる（上げないと iPhone に古いキャッシュが残る）
- 公開: コミット後に `scripts/公開.command` を実行（`app/` だけを gh-pages ブランチに push。強制プッシュは使わない）
  - 公開URL: https://toshikazusasage-hub.github.io/sekigime-app/
  - リポジトリ: https://github.com/toshikazusasage-hub/sekigime-app （公開リポジトリ。個人情報・参加者の名前・会場名を書かない）
  - コミットの作成者は GitHub の匿名アドレス（このリポジトリの git 設定済み）。実名・個人メールでコミットしない
- localhost ではキャッシュを使わない。オフライン動作を確かめるときは URL に `?sw` を付ける

## 注意
- ビルドなし・外部ライブラリなし（オフラインで動かすため）
- 席の番号と引いた結果は端末内にだけ保存する
- 学習アプリと同じドメインで公開している。`app/sw.js` のキャッシュ名は `sekigime-` で始め、他アプリのキャッシュを消さない
- iPhone ではホーム画面に追加したアプリの中で使う（Safari のタブとは保存場所が別）
