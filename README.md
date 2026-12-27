# THE WEST LOOP

React + TypeScript + Vite で生成する静的サイト。Node.js 22 で npm install、npm run dev。npm run build でデータ検証・型検査を経て dist/ を生成し、npm run preview で確認する。サーバー側のアプリやデータベースは不要。

## コンテンツ

- src/trip.json に旅程、費用、準備、写真情報、地図座標を収録。出発日とチェック状態は閲覧ブラウザに保存。
- src/notes/bonneville.json を参考にテーマごとに小文字英数字とハイフンの JSON ファイルを作る。days は1始まり、全体記事は空配列。ファイル名が記事URLになる。記事一覧と関連日はビルド時に自動で取り込まれる。
- このチャットで「反映して」と依頼すると AGENTS.md の手順で更新する。サイト自身はチャット履歴にアクセスしない。

## GitHub Pages

main への push と PR はビルド検証のみ。公開する場合は予算・旅程と写真の掲載条件を確認し、Settings → Pages → Source を GitHub Actions に設定。Actions → West Loop → Run workflow で main を選択して実行する。公開対象は dist/ のみ。元の添付 HTML と旧版のバックアップは Git 管理外。
