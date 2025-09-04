#!/bin/bash

echo "🚀 Webex Service App Token Getter - Quick Start"
echo "================================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    if [ -f env.example ]; then
        cp env.example .env
        echo "⚠️  Please edit .env file with your actual credentials before continuing"
        echo "   Required variables:"
        echo "   - SA_CLIENTID (Service App Client ID)"
        echo "   - SA_CLIENTSECRET (Service App Client Secret)"
        echo "   - INT_CLIENTID (Integration App Client ID)"
        echo "   - INT_CLIENTSECRET (Integration App Client Secret)"
        echo ""
        read -p "Press Enter after updating .env file..."
    else
        echo "❌ env.example file not found. Please create .env file manually."
        exit 1
    fi
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p token-storage logs

# Test the server
echo "🧪 Testing server..."
npm test

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 Setup completed successfully!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Start ngrok tunnel: npm run ngrok"
    echo "2. Update your Webex app configuration with the new URLs"
    echo "3. Start the server: npm run dev"
    echo "4. Test the webhook endpoint"
    echo ""
    echo "📚 For more information, see README.md"
else
    echo ""
    echo "⚠️  Server test failed. Please check your configuration."
    echo "💡 Make sure all required environment variables are set in .env"
fi
