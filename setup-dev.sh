#!/bin/bash

# Development Environment Setup Script for Unix/Linux/macOS

echo "Setting up User Stories Search System development environment..."

# Check Node.js version
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed. Please install Node.js 18 or higher."
    exit 1
fi

NODE_VERSION=$(node --version)
echo "Node.js version: $NODE_VERSION"

# Check npm version
NPM_VERSION=$(npm --version)
echo "npm version: $NPM_VERSION"

# Install dependencies
echo -e "\nInstalling dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "Error: Failed to install dependencies."
    exit 1
fi

# Create logs directory
if [ ! -d "logs" ]; then
    mkdir logs
    echo "Created logs directory"
fi

# Copy environment file if it doesn't exist
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "Created .env file from .env.example"
    echo "Please edit .env file with your API keys and database URL"
fi

# Build CSS
echo -e "\nBuilding CSS..."
npx tailwindcss -i ./public/css/input.css -o ./public/css/output.css --minify

if [ $? -ne 0 ]; then
    echo "Warning: CSS build failed. Will try again during development."
fi

# Check if required environment variables are set
echo -e "\nChecking environment configuration..."

if [ -f ".env" ]; then
    REQUIRED_VARS=("MONGODB_URI" "MISTRAL_API_KEY" "GROQ_API_KEY")
    MISSING_VARS=()
    
    for var in "${REQUIRED_VARS[@]}"; do
        if ! grep -q "^$var=.\\+" .env; then
            MISSING_VARS+=("$var")
        fi
    done
    
    if [ ${#MISSING_VARS[@]} -gt 0 ]; then
        echo "Warning: The following environment variables need to be configured:"
        for var in "${MISSING_VARS[@]}"; do
            echo "  - $var"
        done
        echo "Please edit the .env file with your actual API keys and database URL"
    else
        echo "Environment variables are configured"
    fi
fi

echo -e "\nSetup complete!"
echo -e "\nNext steps:"
echo "1. Edit .env file with your API keys and database URL"
echo "2. Run 'npm run dev' to start the development server"
echo "3. Open http://localhost:3000 in your browser"
echo -e "\nAvailable commands:"
echo "  npm run dev      - Start development server with auto-reload"
echo "  npm start        - Start production server"
echo "  npm test         - Run tests"
echo "  npm run build    - Build CSS"
