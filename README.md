# MongoDB Manager

A desktop application for managing MongoDB databases, similar to MongoDB Compass. Built with Next.js, Tauri, and TypeScript.

## Features

- ✅ **Connection Management**: Store and manage multiple MongoDB connections with encrypted credentials (OS keychain)
- ✅ **Database Explorer**: Browse databases and collections in a tree view
- ✅ **Document Viewer**: View, filter, paginate, and manage documents
- ✅ **User & Role Management**: Create, delete users and manage role assignments
- ✅ **Index Management**: View and manage collection indexes
- ✅ **Aggregation Pipeline**: Execute aggregation pipelines
- 🚧 **Schema Analysis**: Coming soon
- 🚧 **Import/Export**: Coming soon

## Prerequisites

- Node.js 18+ and npm
- Rust 1.77.2+
- MongoDB instance (local or remote)

## Quick Start

\`\`\`bash
# Install dependencies
npm install

# Run in development mode
npm run tauri:dev

# Build for production
npm run tauri:build
\`\`\`

## Tech Stack

- Next.js 14+, React, TypeScript, Tailwind CSS
- Tauri 2.x (Rust desktop framework)
- MongoDB Node.js Driver
- OS Keychain integration for credential encryption

## Usage

1. Create a connection with your MongoDB details
2. Browse databases and collections in the sidebar
3. View and edit documents with pagination and filtering
4. Manage users and roles in the Users & Roles tab

## License

MIT
