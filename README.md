# Secure Auth Infrastructure Project

本プロジェクトは、NestJS、Next.js、Prisma、MySQL、Redisを組み合わせた、プロダクションレベルのセキュアなJWT認証・認可基盤のサンプル実装です。
ロールベースの機能アクセス制御（RBAC）や機密情報の自動ログマスク、サイレントリフレッシュ機能などを備えています。

## 📁 フォルダ・ファイル構成

```text
.
├── api/                    # バックエンド (NestJS)
    ├── src/
    │   ├── auth/           # 認証・認可 (JWT, Guard, Strategies)
    │   ├── common/         # 共通基盤 (Log mask, Global Exception, Validations)
    │   │   ├── interceptors/logging.interceptor.ts  # 機密情報のマスク処理
    │   │   └── filters/http-exception.filter.ts    # 例外レスポンスの統一
    │   ├── database/       # データアクセス (Prisma, Redis)
    │   └── main.ts         # エントリーポイント / グローバル設定
    ├── prisma/
    │   └── schema.prisma   # データベーススキーマ定義
    ├── test/               # シナリオ検証スクリプト (Integration Test)
    └── .env                # 【最重要】バックエンド・DB・Redisの環境設定
 
├── client/                 # フロントエンド (Next.js)
    ├── app/                # ページ構成 (App Router)
    ├── components/         # UI部品 (FeatureGate, ProtectedRoute等)
    ├── context/
    │   └── AuthContext.tsx # 認証状態・ゲスト管理の核
    ├── lib/
    │   └── api-client.ts   # Axios初期化・サイレントリフレッシュ実装
    └── .env.local          # 【重要】API接続先等の環境設定
│
├── docker-compose.yml      # インフラ設定 (MySQL 8.4, Redis)
├── openapi.yaml            # API仕様書 (Swagger形式)
├── 要件定義書.md            # システム要件・機能要件
├── アーキテクチャ構成図.md     # システム構成図
├── 外部設計書.md            # 画面・API・セキュリティ設計
├── データベース設計書.md       # ER図・テーブル定義
└── ローカル環境構築手順書.md    # セットアップ・テスト実行手順
```

## 🚀 主要な機能と実装

### 1. セキュアな認証・セッション管理
- **双方向トークン方式**: 短寿命の `AccessToken` (メモリ保持) と長寿命の `RefreshToken` (Redis管理) を採用。
- **サイレントリフレッシュ**: トークン期限切れ時にフロントエンドで自動更新し、ユーザー体験を損なわずセキュリティを担保。
- **ゲストアクセス**: 未ログイン状態でも一時的なゲストトークンを発行し、ロールに基づいた機能制限を適用可能。

### 2. 高度な認可 (RBAC)
- **Feature-based Access**: ロールごとに許可された「機能（Feature）」のリストを持ち、`@Features()` デコレータでAPIエンドポイント、`FeatureGate` でUIコンポーネントをきめ細かく制御。

### 3. 堅牢な共通基盤
- **機密情報マスク**: ログ出力時にパスワードやトークンなどの機密項目を自動検知して `***` に隠蔽。
- **グローバル例外フィルタ**: 全エラーのレスポンス形式を統一し、本番環境での情報漏洩（スタックトレース等）を防止。

## 🔄 リクエスト処理フロー

本システムにおける1回のリクエストが辿る標準的なパスを以下に示します。共通基盤の各機能が、ビジネスロジックに到達する前後に介入し、セキュリティと品質を担保します。

```mermaid
sequenceDiagram
    participant C as Client (Web)
    participant G as Guards (JWT/RBAC)
    participant I_Pre as Interceptor (Prep)
    participant P as Pipes (Validation)
    participant Ctrl as Controller / Service
    participant I_Post as Interceptor (Format)
    participant F as Exception Filter

    C->>G: 1. リクエスト送信
    G->>G: 認証・権限制御
    alt 権限なし
        G-->>C: 401/403 Error
    else 権限あり
        G->>I_Pre: 次の処理へ
        I_Pre->>I_Pre: 機密情報のログマスク
        I_Pre->>P: 2. 入力バリデーション
        alt データ不正
            P-->>C: 400 Bad Request
        else データOK
            P->>Ctrl: 3. ビジネスロジック実行
            Ctrl->>Ctrl: DB/Redis操作
            alt 成功
                Ctrl->>I_Post: レスポンス返却
                I_Post->>I_Post: { data, meta } ラッピング
                I_Post-->>C: 200/201 Success
            else 失敗
                Ctrl->>F: 例外のスロー
                F->>F: エラー形式の統一化
                F-->>C: 固定形式のError JSON
            end
        end
    end
```

## ⚙️ 環境設定 (Environment Variables)

プロジェクトの動作には、バックエンドおよびフロントエンドの双方で環境変数の設定が必要です。

### バックエンド (`api/.env`)
| 変数名 | 説明 | 設定例 |
| :--- | :--- | :--- |
| `DATABASE_URL` | MySQLへの接続文字列 | `mysql://root:password@localhost:3310/auth_dev_db` |
| `REDIS_HOST` | Redisサーバーのホスト名 | `127.0.0.1` |
| `REDIS_PORT` | Redisサーバーのポート番号 | `6379` |
| `JWT_ACCESS_SECRET` | Access Token署名用秘密鍵 | `dev-secret-access-key` |
| `JWT_REFRESH_SECRET` | Refresh Token署名用秘密鍵 | `dev-secret-refresh-key` |
| `ALLOWED_ORIGINS` | CORS許可オリジン (フロントエンド) | `http://localhost:3001` |

### フロントエンド (`client/.env.local`)
| 変数名 | 説明 | 設定例 |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | バックエンドAPIのベースURL | `http://localhost:3000` |

---

## 🛠️ クイックスタート

詳細な構築手順は [ローカル環境構築手順書.md](./ローカル環境構築手順書.md) を参照してください。

```bash
# 1. インフラ起動
docker compose up -d

# 2. バックエンド起動
cd api && npm install && npx prisma migrate dev && npm run start:dev

# 3. フロントエンド起動
cd client && npm install && npm run dev
```

## 🧪 テストの実行

```bash
# APIシナリオテスト (認証フロー一括検証)
cd api && sh test/integration_verify.sh
```
