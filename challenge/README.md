# iCHÉ. 100日推しチャレンジ 本番候補
試遊版から採用した素材・画面を維持して Supabase に記録を保存する。架空ファン、試遊ポイント加算、翌日操作は含めない。

## 認証
Googleログインのみ。OAuth PKCE、固定コールバック https://iche-jp.pages.dev/challenge/index.html 、同一タブで15分以内にコード交換し、サーバーのGoogle identityを確認する。セッションはチャレンジ専用キーで端末へ保存し、既存の管理認証と分離する。Xログイン・匿名・メールOTPの導線なし。X画像シェアは維持。クライアントに置くのは公開APIキーのみ。Google client secret はSupabaseだけに保存。
本番の既存管理者用Email認証は維持。Google providerと戻り先は設定済み。本番OAuth実機試験は未完。

## データと公開
本番基盤・inventory/public・memories・管理4移行は適用済み。検証データを移行しない。公開プロフィールは初期非公開、本人と推しの公開設定の双方がONのときファン一覧に表示。50件ずつ。
思い出は非公開バケット iche-challenge-memories、1記録1JPEG、最大512KiB、長辺1200px以下・JPEG化しEXIFを除去。画像は共有カードに含まない。回答掲載は任意。管理APIは既存 iche_admins のサーバー権限を必須とする。

## 公開前に
このブランチは未公開。公式ホーム・アイドル詳細・既存管理画面導線の統合、Google同意画面公開設定、利用規約・プライバシー、実機ログイン/ショップ/画像/既存管理ログインを確認してからmainへ反映する。
モック検証: node challenge/tests/google-auth.cjs ; node challenge/tests/backend-ui.cjs ; node challenge/tests/memory.cjs
