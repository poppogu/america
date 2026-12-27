# THE WEST LOOP

React + TypeScript + Vite で生成する静的サイト。Node.js 22 で npm install、npm run dev。npm run build でデータ検証・型検査を経て dist/ を生成し、npm run preview で確認する。サーバー側のアプリやデータベースは不要。

## コンテンツ

- src/trip.json に旅程、費用、準備、写真情報、地図座標を収録。出発日とチェック状態は閲覧ブラウザに保存。
- 各スポットの基本情報は src/week-one.json と src/inland.json。src/destination-details.json に写真のファイル名から拡張子を除いたキーで見どころと訪問メモを追加する。
- src/notes/ の記事は、kind が story なら読み物、ride ならバイク旅ガイドに表示される。spots にスポットのキーを書くと、立ち寄り先と当日の旅程から記事へリンクされる。既存の調査メモは days（1始まり）で旅程と紐づく。
- このチャットで「反映して」と依頼すると AGENTS.md の手順で更新する。サイト自身はチャット履歴にアクセスしない。

## GitHub Pages

main への push と PR はビルド検証のみ。公開する場合は予算・旅程と写真の掲載条件を確認し、Settings → Pages → Source を GitHub Actions に設定。Actions → West Loop → Run workflow で main を選択して実行する。公開対象は dist/ のみ。元の添付 HTML と旧版のバックアップは Git 管理外。
