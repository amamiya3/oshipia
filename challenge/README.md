# iCHÉ. 100日推しチャレンジ 本番候補
このディレクトリは試遊版 dcfa79eb2d6b0399a5049c709552781ef92547db の画面・採用素材を維持し、サーバー保存へ切り替えたもの。試遊の localStorage、架空ファン、翌日操作、ポイント付与は含めない。

## リリース前の必須作業
- 基盤 migration（20261218200000）と inventory/public migration（20261219062000）を検証環境に適用。加えて memory migration（20261219070000）を検証環境に適用する。inventory/public と memory migration は現時点で本番DBに永続適用していない。
- Supabaseの匿名認証、Cloudflare Turnstileを検証環境で設定し、backend.js の CAPTCHA_SITE_KEY を承認済み公開サイトキーで設定する。未設定時の新規登録は意図的に失敗する。service role / Turnstile secret はクライアントに置かない。既存のアイチェ管理者認証との競合がないことを検証する。
- 匿名アカウントの復旧/機種変更対応、画像アップロード（非公開ストレージ）・思い出アルバム・X画像共有、公式ホーム及びアイドル詳細からの導線、Safari実機、他ユーザーとの隔離検証を完了するまで main にマージしない。
- アイチェ本体へのホームリンクはこの段階では追加しない。
- 公開プロフィールのファン表示は最大50件ずつ。公開プロフィール全体と推し個別双方が公開された場合にのみ一覧に掲載する。

## 検証
`node challenge/tests/backend-ui.cjs` はモックAPIによる実装操作。実際の匿名登録は未検証。
DBテストは、既存の基盤migrationが適用済みでチャレンジに実データがない隔離環境で、inventory/public migrationの最後の commit を除去したSQLに tests/inventory-rollback.sql または tests/roles-rollback.sql を連結し、別々のトランザクションとして実行。必ず最後に rollback し、テストユーザー・テーブルが残っていないことを確認する。

## 思い出画像・共有
- 非公開バケット iche-challenge-memories。1記録1JPEG、先にスタンプが必要（DAY 1–100）。最大512KiB、ブラウザで長辺1200px以下・JPEG化しEXIFを除去。アップロード/取得/削除はStorage APIで行い、storage.objects をSQLで直接削除しない。
- 公開プロフィール・ファン一覧へパスを出さない。共有画像は100マスの履歴・推し名・日数・お題・任意の回答のみ。画像は共有処理へ渡さない。回答が長い場合はカードに収まる範囲を省略記号で表示。Web Share API使用可能なら画像付き共有、不可能なら保存とX投稿画面を別に操作。
- node challenge/tests/memory.cjs と backend-ui.cjs でモック検証。DBロール検査は2つの新規migrationを1トランザクションに連結し最後に tests/memories-rollback.sql を続ける。実Storage APIによるアップロード・他ユーザーの取得拒否・削除とiPhoneの共有は未検証。
