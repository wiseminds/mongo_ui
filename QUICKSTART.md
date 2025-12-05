# Quick Start Guide - MongoDB Manager

## Overview
This is a desktop application for managing MongoDB databases, built with Next.js and Tauri. It provides a GUI similar to MongoDB Compass for managing connections, databases, collections, documents, users, and roles.

## What Has Been Built

### ✅ Completed Features

1. **Connection Management**
   - Save/edit/delete MongoDB connection profiles
   - Encrypted password storage via OS keychain (macOS Keychain/Windows Credential Manager)
   - Support for SSL, authentication, replica sets

2. **Database Explorer**
   - Tree view of databases and collections
   - Create/drop collections
   - Real-time navigation

3. **Document Viewer**
   - Paginated document viewing (table format)
   - JSON filter queries
   - Document CRUD operations (view, delete)
   - Shows 20 documents per page with navigation

4. **User & Role Management**
   - List users in selected database
   - Create new users with roles (read, readWrite, dbAdmin, etc.)
   - Delete users
   - View role assignments

5. **Backend Infrastructure**
   - Rust backend with Tauri for desktop integration
   - Node.js sidecar for MongoDB operations
   - Secure IPC between frontend and backend
   - Local storage for connection profiles

### 🚧 Planned but Not Yet Implemented

- Aggregation Pipeline Visual Builder (backend ready)
- Index Management UI (backend ready)
- Document insert/update dialogs
- Schema analysis and inference
- Import/Export tools
- Query history
- Database statistics dashboard

## Running the Application

### Development Mode

```bash
# Start Next.js dev server and Tauri app
npm run tauri:dev
```

This will:
1. Start Next.js on http://localhost:3000
2. Build the Rust backend
3. Launch the desktop application
4. Enable hot-reload for frontend changes

**First run may take 5-10 minutes** to compile Rust dependencies.

### Production Build

```bash
# Build optimized desktop application
npm run tauri:build
```

Output location: `src-tauri/target/release/bundle/`
- macOS: `.dmg` file in `macos/`
- Windows: `.msi` file in `msi/`
- Linux: `.AppImage` or `.deb` in respective folders

## Testing Without MongoDB

If you don't have MongoDB installed locally:

```bash
# Run MongoDB in Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or with authentication
docker run -d -p 27017:27017 --name mongodb \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  mongo:latest
```

Then connect with:
- Host: localhost
- Port: 27017
- Username: admin (if authentication enabled)
- Password: password (if authentication enabled)

## Project Structure

```
/Users/mac/workspace/node/mongo/
├── app/                        # Next.js pages
├── components/                 # React components
│   ├── connection-dialog.tsx   # New/edit connection form
│   ├── connection-manager.tsx  # Connection list screen
│   ├── database-explorer.tsx   # Sidebar tree view
│   ├── document-viewer.tsx     # Document table/grid
│   ├── user-management.tsx     # User/role management
│   └── ui/                     # Shadcn components
├── lib/
│   ├── store.ts               # Zustand state management
│   ├── tauri-api.ts           # Frontend API wrapper
│   └── utils.ts
├── types/
│   └── index.ts               # TypeScript interfaces
├── src-tauri/
│   ├── src/
│   │   ├── commands.rs        # Tauri command handlers
│   │   ├── keychain.rs        # OS keychain integration
│   │   ├── storage.rs         # Connection storage
│   │   ├── types.rs
│   │   └── lib.rs             # App entry point
│   ├── mongo-bridge.js        # Node.js MongoDB driver wrapper
│   ├── Cargo.toml
│   └── tauri.conf.json
└── package.json
```

## Key Technologies

- **Next.js 16** with App Router and static export
- **Tauri 2.x** for desktop framework (Rust)
- **MongoDB Node.js Driver** for database operations
- **Shadcn UI + Tailwind CSS** for interface
- **Zustand** for state management
- **keyring crate** for OS keychain integration

## Development Notes

### Adding New Features

1. **New MongoDB Operation**:
   - Add function to `src-tauri/mongo-bridge.js`
   - Create Rust command in `src-tauri/src/commands.rs`
   - Register in `src-tauri/src/lib.rs` invoke_handler
   - Add TypeScript method to `lib/tauri-api.ts`
   - Use in React components

2. **New UI Component**:
   - Create in `components/`
   - Import Shadcn components from `components/ui/`
   - Use Zustand store for global state
   - Call TauriAPI methods for backend operations

### Common Issues

**"Node not found" when running Tauri**
- Ensure Node.js is in your PATH
- Check: `which node` and `node --version`

**Rust compilation errors**
- Update Rust: `rustup update`
- Clean build: `cd src-tauri && cargo clean`

**Connection fails**
- Verify MongoDB is running
- Check firewall settings
- Test with mongosh: `mongosh mongodb://localhost:27017`

**Keychain permission denied**
- Grant keychain access in System Preferences (macOS)
- Run app with proper permissions

## Next Steps

To complete the application, implement:

1. **Document Edit Dialog** (high priority)
   - Modal for editing documents as JSON
   - Validation and error handling

2. **Aggregation Pipeline Builder** (UI needed)
   - Visual stage builder
   - Pipeline preview with results

3. **Index Management UI** (UI needed)
   - Show indexes with details
   - Create/drop indexes with form

4. **Schema Analyzer** (new feature)
   - Sample documents and infer types
   - Show field distribution

5. **Import/Export** (new feature)
   - File picker integration
   - JSON/CSV format support

## Resources

- [Tauri Documentation](https://tauri.app/v2/guides/)
- [Next.js Documentation](https://nextjs.org/docs)
- [MongoDB Node.js Driver](https://www.mongodb.com/docs/drivers/node/current/)
- [Shadcn UI Components](https://ui.shadcn.com/)

## Support

For issues or questions:
1. Check the console/terminal for error messages
2. Verify MongoDB connection with mongosh
3. Review Tauri logs for backend errors
4. Check browser DevTools for frontend errors
