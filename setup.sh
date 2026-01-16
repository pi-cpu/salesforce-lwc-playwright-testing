#!/bin/bash
# ============================================
# Salesforce LWC UIテスト自動化フレームワーク
# セットアップスクリプト
# ============================================
#
# 使い方:
#   chmod +x setup.sh
#   ./setup.sh
#
# このスクリプトは以下を実行します:
# 1. Node.jsバージョン確認
# 2. npm依存関係のインストール
# 3. Playwrightブラウザのインストール
# 4. 環境変数ファイルの作成
# 5. 必要なディレクトリの作成

set -e  # エラー時にスクリプトを停止

# 色の定義（出力を見やすく）
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ============================================
# ヘルパー関数
# ============================================

print_header() {
    echo ""
    echo -e "${BLUE}============================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}============================================${NC}"
    echo ""
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "  $1"
}

# ============================================
# メイン処理
# ============================================

print_header "Salesforce LWC UIテスト自動化フレームワーク セットアップ"

echo "このスクリプトは以下を実行します:"
echo "  1. Node.jsバージョン確認"
echo "  2. npm依存関係のインストール"
echo "  3. Playwrightブラウザのインストール"
echo "  4. 環境変数ファイルの作成"
echo "  5. 必要なディレクトリの作成"
echo ""

# ============================================
# ステップ1: Node.jsバージョン確認
# ============================================

print_header "ステップ1: Node.jsバージョン確認"

if ! command -v node &> /dev/null; then
    print_error "Node.jsがインストールされていません"
    echo ""
    echo "Node.js v18以上をインストールしてください:"
    echo "  - 公式サイト: https://nodejs.org/"
    echo "  - nvm使用: nvm install 18"
    echo "  - Homebrew: brew install node"
    exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
echo "Node.jsバージョン: $(node -v)"

if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js v18以上が必要です（現在: v$NODE_VERSION）"
    echo ""
    echo "Node.jsをアップグレードしてください:"
    echo "  - nvm使用: nvm install 18 && nvm use 18"
    exit 1
fi

print_success "Node.jsバージョンOK"

# npmバージョン確認
echo "npmバージョン: $(npm -v)"
print_success "npmバージョンOK"

# ============================================
# ステップ2: npm依存関係のインストール
# ============================================

print_header "ステップ2: npm依存関係のインストール"

echo "依存関係をインストール中..."
npm install

if [ $? -eq 0 ]; then
    print_success "依存関係のインストール完了"
else
    print_error "依存関係のインストールに失敗しました"
    exit 1
fi

# ============================================
# ステップ3: Playwrightブラウザのインストール
# ============================================

print_header "ステップ3: Playwrightブラウザのインストール"

echo "Playwrightブラウザをインストール中..."
echo "（Chromium, Firefox, WebKitがダウンロードされます）"
echo ""

npx playwright install

if [ $? -eq 0 ]; then
    print_success "Playwrightブラウザのインストール完了"
else
    print_error "Playwrightブラウザのインストールに失敗しました"
    exit 1
fi

# ============================================
# ステップ4: 環境変数ファイルの作成
# ============================================

print_header "ステップ4: 環境変数ファイルの作成"

if [ -f .env ]; then
    print_warning ".envファイルは既に存在します"
    echo ""
    read -p "上書きしますか? (y/N): " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        cp .env.example .env
        print_success ".envファイルを上書きしました"
    else
        print_info "既存の.envファイルを保持します"
    fi
else
    cp .env.example .env
    print_success ".envファイルを作成しました"
fi

echo ""
print_warning "重要: .envファイルを編集してSalesforce認証情報を設定してください"
echo ""
echo "  設定項目:"
echo "    - SALESFORCE_INSTANCE_URL: SalesforceのログインURL"
echo "    - SALESFORCE_USERNAME: ユーザー名"
echo "    - SALESFORCE_PASSWORD: パスワード"
echo "    - SALESFORCE_SECURITY_TOKEN: セキュリティトークン（必要な場合）"

# ============================================
# ステップ5: 必要なディレクトリの作成
# ============================================

print_header "ステップ5: 必要なディレクトリの作成"

# スクリーンショットディレクトリ
mkdir -p screenshots/baseline
mkdir -p screenshots/current
mkdir -p screenshots/diff
print_success "screenshots/ ディレクトリを作成しました"

# テストデータディレクトリ
mkdir -p test-data
print_success "test-data/ ディレクトリを作成しました"

# テスト結果ディレクトリ
mkdir -p test-results
print_success "test-results/ ディレクトリを作成しました"

# ドキュメントディレクトリ
mkdir -p docs
print_success "docs/ ディレクトリを作成しました"

# ============================================
# セットアップ完了
# ============================================

print_header "セットアップ完了!"

echo -e "${GREEN}フレームワークのセットアップが完了しました！${NC}"
echo ""
echo "次のステップ:"
echo ""
echo "  1. .envファイルを編集してSalesforce認証情報を設定"
echo "     ${YELLOW}vim .env${NC}"
echo ""
echo "  2. テストを実行"
echo "     ${YELLOW}npm run test:e2e${NC}"
echo ""
echo "  3. テスト結果を確認"
echo "     ${YELLOW}npm run test:e2e:report${NC}"
echo ""
echo "トラブルシューティング:"
echo "  - README.md を参照"
echo "  - docs/learning-notes.md で学習を記録"
echo ""
echo -e "${BLUE}Happy Testing! 🚀${NC}"
echo ""

# ============================================
# オプション: テスト環境の確認
# ============================================

echo ""
read -p "Playwrightの動作確認を実行しますか? (y/N): " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "Playwright動作確認中..."
    echo ""

    # Playwrightのバージョン確認
    npx playwright --version

    echo ""
    print_success "Playwrightの動作確認完了"
    echo ""
    echo "テストを実行する準備ができました！"
fi

exit 0
