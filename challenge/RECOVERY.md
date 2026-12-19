# 100日チャレンジ：引き継ぎ（開発版）
- 匿名ユーザーを `updateUser({email})` で既存の同じ Auth user ID に紐付ける。新規 signUp やデータコピーはしない。
- Change Email テンプレートの認証コード（email_change）を入力。別端末の復旧は Magic Link テンプレートのコード（email）と `shouldCreateUser:false`。プロフィールが存在し、本人確認済みであることを一時クライアントで確認してから通常セッションに反映。登録済み端末のセッションを復旧操作で上書きしない。
- メールは Auth のみに置き、公開情報やチャレンジ管理APIには追加しない。設定が済んだ人だけ端末ログアウト可能。未設定の匿名ユーザーは端末/ブラウザーを失うと復旧できない。既存別アカウントとの結合・メールアドレス変更は未対応（自動結合なし）。
- CAPTCHA とメールの設定が完了するまで `RECOVERY_ENABLED=false`。本番を変更しない。
## 検証・公開チェック
1. 検証用プロジェクトに SMTP または Send Email Hook を設定。既定SMTPは一般ユーザーへの配信に使えない。メール確認を有効にし、自動確認を無効にする。Secure email change は維持する。
2. Magic Link と Change Email の既存テンプレートに `{{ .Token }}` のコードを追加。管理者の既存リンク認証を壊さないよう、既存リンクと有効なリダイレクト設定は維持する。公開用サイトキーと秘密キーを適切に設定（秘密キーはクライアントに入れない）。
3. 検証専用フロントの API/公開キー、Turnstile サイトキー、RECOVERY_ENABLED を検証用に切り替える。本番の値は未変更のまま。
4. 匿名登録→記録と交換アイテム作成→メール確認→ユーザーID不変と写真を確認→別ブラウザーで復旧→同一記録。メール重複・不正OTP・期限切れ・再送・既存ユーザーの上書き拒否・匿名ログアウト拒否・本番管理認証への影響・Safari/ホーム画面追加を試す。
5. 問題ない場合のみ本番の認証・メール設定を構成し、検証後にフラグを有効化。一般公開前にメール到達とレート制限を確認。
## テスト
`node challenge/tests/recovery.cjs` / `node challenge/tests/backend-ui.cjs` / `node challenge/tests/memory.cjs`。現時点はSDKのモックテスト、実メール・実機未確認。

## X / Google（任意連携、メールとは独立）
- マイページの引き継ぎ画面から X または Google を `linkIdentity` で既存 Auth ユーザーに紐付け。連携済み表示と、別端末の `signInWithOAuth` での引き継ぎ。両方連携可能、メール登録必須ではない。Xの投稿・フォロー権限は要求しない。OAuth済みだけでチャレンジプロフィールを作成しない（プロバイダー側で未連携のAuthユーザー自体が生成される場合はある）。
- PKCE、同じタブの一時 sessionStorage クライアント、明示的なcallback交換。期限15分、固定callback、元セッションとプロフィールを確認し、既存データの上書きや別人へのリンクを拒否。認証コードやプロバイダートークンを通常セッションへ保存しない。一時フローは終了・中断後に破棄。X/Googleとも設定前は無効、メールとは別のフラグ。
- Supabase の Manual Identity Linking を検証用プロジェクトで有効化。Google Cloud の Web OAuthクライアントとX DeveloperのOAuth 2.0（provider: 'x'、旧twitterではない）アプリを作成。Xは読み取り専用、必要なメール取得設定、利用規約・プライバシーURLを構成。各Client ID/Secretは検証用Supabaseのプロバイダー設定だけに登録。Git/フロントに秘密を置かない。
- 検証用OAuthプロバイダーのcallback: https://zlhteqqehntmstmpdfnn.supabase.co/auth/v1/callback 。本番は別途 https://dhoszxrynbekwpwexzpp.supabase.co/auth/v1/callback 。Supabase側の追加redirect許可は、実際に用意した検証サイトの /challenge/index.html?iche_oauth=1 を正確に登録（本番の既存管理ログイン設定を維持）。OAuthクライアントの同意画面/公開設定、必要な審査、X API利用条件・費用は実設定時に確認。
- 実機・実OAuthの試験前は SOCIAL_PROVIDERS の x/google を false のままにする。SDK 2.49.4 は現行固定版のまま。OAuth2 x のサーバー互換性は実フロー未試験なので、必要なら検証環境でSDK更新して全回帰試験を行う。既存Authユーザーとの自動マージ・解除・連携先変更なし。
- `node challenge/tests/social-recovery.cjs` で両provider、元ID維持・別ID拒否・未登録プロフィール拒否・中断/期限/同一タブのPKCE・上書き防止をモック検証。実機では両providerへの同意画面→同一ID紐付け→別ブラウザー復旧、X/Google両方で同じアカウント、拒否/キャンセル、PWAでタブが別になる場合、管理者ログイン影響を確認する。現在のテストはSDKをモックしたもので、コード交換の実通信は未試験。
