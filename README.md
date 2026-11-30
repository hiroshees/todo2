# TODO

ブラウザだけで使える、シンプルな TODO アプリです。フレームワークを使わず、TypeScript で作っています。

**公開ページ: https://hiroshees.github.io/todo2/**

## 機能

- タスクの追加・編集・完了の切り替え・削除
- 期限の設定（期限切れと今日が期限のタスクを強調表示）
- 優先度の設定（高・中・低）
- タグ付け（1つのタスクに複数設定可能）
- タスク名の検索（全角・半角、大文字・小文字を区別しない）
- 状態（すべて・未完了・完了）とタグによる絞り込み
- 並び替え（新しい順・期限が近い順・優先度が高い順。完了したタスクは常に後ろに表示）
- OS の設定に合わせたダークモード

## データの保存について

タスクはブラウザの localStorage に保存され、サーバーには送信されません。

- 別の端末やブラウザとは同期しません。同じブラウザで開いた別のタブには、変更が反映されます。
- ブラウザのサイトデータを削除すると、タスクも消えます。
- データは URL のオリジン（プロトコル・ホスト・ポート）ごとに保存されます。公開ページとローカル環境のデータは別々で、ローカルでもポートが変わると別のデータになります。
- 公開ページの保存領域は、同じ `hiroshees.github.io` で公開されている他のページと共通です。

## 開発

### 必要なもの

- Node.js 24
- pnpm 10

### セットアップ

```bash
git clone https://github.com/hiroshees/todo2.git
cd todo2
pnpm install
pnpm dev
```

起動後、ターミナルに表示される URL（通常は http://localhost:5173 ）を開きます。

### コマンド

| コマンド            | 内容                                     |
| ------------------- | ---------------------------------------- |
| `pnpm dev`          | 開発サーバーを起動する                   |
| `pnpm build`        | 型チェックをして、`dist/` にビルドする   |
| `pnpm preview`      | ビルドしたアプリをローカルで表示する     |
| `pnpm typecheck`    | 型チェックだけを実行する                 |
| `pnpm lint`         | ESLint でコードをチェックする            |
| `pnpm format`       | Prettier でファイルを整形する            |
| `pnpm format:check` | ファイルを変更せずに、整形済みか確認する |

### 使用技術

TypeScript / Vite / Tailwind CSS / ESLint / Prettier

typescript-eslint 8.74.0 が TypeScript 7 に対応していないため、TypeScript は 6.0 系に固定しています。

### ファイル構成

```text
index.html         画面の HTML と、一覧や入力欄のテンプレート
src/
├── main.ts        状態の管理、イベント処理、画面の更新
├── render.ts      タスク、タグ、件数の表示内容の作成
├── todo-form.ts   追加と編集で共通の入力フォーム
├── todos.ts       タスクの作成・更新・削除、絞り込み、並び替え
├── storage.ts     localStorage への保存、読み込み、データの検証
├── date.ts        日付の変換と期限の判定
├── dom.ts         DOM 操作の共通処理
├── types.ts       型と選択肢の定義
└── style.css      配色と共通スタイル
```

## デプロイ

`main` ブランチに push すると、[GitHub Actions](.github/workflows/deploy.yml) が整形チェック、lint、ビルドを行い、すべて成功した場合に GitHub Pages へデプロイします。
