#!/bin/bash

# Setup script for local development without Docker

echo "🚀 Setting up Next LMS Portfolio locally..."

# 1. Install dependencies
echo "📦 Installing dependencies..."
npm install

# 2. Setup Database
echo "🗄️  Setting up SQLite database..."
rm -f prisma/dev.db
npx prisma db push
npx prisma db seed

# 3. Start Server
echo "✨ Starting development server..."
echo "Created by @uchidayuma"
npm run dev
