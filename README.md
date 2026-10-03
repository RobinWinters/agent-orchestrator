# 🎨 Agent Orchestrator - Visual AI Workflow Platform

> Build, visualize, and execute AI workflows with drag-and-drop simplicity

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Status](https://img.shields.io/badge/status-alpha-orange)

## 🌟 Overview

Agent Orchestrator is a visual workflow designer and execution platform for orchestrating multiple AI agents (MCP servers). It transforms complex AI workflows into intuitive visual experiences that anyone can build and run - no coding required!

### ✨ Key Features

- **🎯 Visual Workflow Designer** - Drag-and-drop interface for building AI workflows
- **🚀 Parallel Execution Engine** - Run multiple AI tasks simultaneously with smart dependency management
- **🔌 MCP Integration** - Connect to multiple Model Context Protocol servers (Serena, Sequential Thinking, Playwright, etc.)
- **🎓 Beginner-Friendly** - Interactive onboarding, tooltips, and difficulty indicators
- **⚡ Real-time Visualization** - Watch your workflows execute with live status updates
- **🛠️ No-Code Configuration** - Configure AI tools through intuitive forms

## 🚦 Quick Start

### Prerequisites

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- MCP servers (Serena, Sequential Thinking) installed locally

### Installation

```bash
# Clone the repository
git clone https://github.com/RobinWinters/agent-orchestrator.git
cd agent-orchestrator

# Install dependencies
pnpm install

# Build all packages
pnpm build
```

### Running the GUI

```bash
# Start the visual workflow designer
cd packages/gui
pnpm dev

# Open browser to http://localhost:5173
```

### Starting MCP Servers

```bash
# Start Serena (code analysis)
cd /path/to/serena
serena start-mcp-server --transport sse --port 9121

# Start Sequential Thinking (AI planning)
cd /path/to/servers/src/sequentialthinking
pnpm build && node dist/index.js
```

## 📦 Project Structure

```
agent-orchestrator/
├── packages/
│   ├── gui/                    # Visual workflow designer (React + TypeScript)
│   ├── mcp-orchestrator/        # MCP server integration layer
│   ├── parallelizer/           # Parallel execution engine
│   ├── context-playbook/       # Context management
│   ├── worker/                 # Background job processing
│   └── self-updater/          # Auto-documentation system
├── workflows/                   # Example workflow definitions
├── examples/                    # Demo scripts and tutorials
└── docs/                       # Documentation
```

## 🎮 Using the Visual Designer

1. **Drag & Drop** - Drag tools from the sidebar onto the canvas
2. **Connect** - Link tools by dragging between connection points
3. **Configure** - Click tools to set parameters
4. **Execute** - Hit play to run your workflow
5. **Monitor** - Watch real-time execution with visual feedback

## 🔧 What Can You Build?

### Real-World Examples

- **🔍 Code Analysis** - Analyze repositories for patterns, bugs, and improvements
- **📚 Documentation Generation** - Auto-generate docs from code
- **🐛 Bug Detection** - Find potential issues and code smells
- **🔄 Refactoring Assistant** - Plan and execute code improvements
- **🧪 Test Generation** - Create test cases automatically
- **🌐 Web Scraping** - Extract data from websites (with Playwright)
- **📊 Data Processing** - Transform and analyze data

## 🛠️ Development Status

### ✅ Completed
- Visual workflow designer with drag-and-drop
- Parallel execution engine
- MCP SDK integration
- Node configuration panel
- Interactive onboarding
- Real-time execution visualization

### 🚧 In Progress
- Workflow persistence and saving
- Complete button functionality
- Error handling improvements
- Testing framework
- Documentation

### 📋 Planned
- Workflow templates library
- Collaborative editing
- Cloud deployment
- Mobile app
- AI-powered workflow suggestions

## 🤝 Contributing

We welcome contributions! Areas where you can help:

1. **Complete GUI functionality** - Wire up remaining buttons and features
2. **Add more MCP adapters** - Support for additional AI servers
3. **Create workflow templates** - Share useful workflow patterns
4. **Improve documentation** - Help others get started
5. **Testing** - Add unit and integration tests

### Development Setup

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Lint code
pnpm lint

# Build all packages
pnpm build
```

## 📄 License

MIT License - See [LICENSE](LICENSE) file for details

## 🙏 Acknowledgments

Built on top of:
- [Model Context Protocol (MCP)](https://modelcontextprotocol.org)
- [React Flow](https://reactflow.dev) - Node-based UI
- [Serena](https://github.com/serena/serena) - Code analysis MCP server
- [Sequential Thinking](https://github.com/servers/sequential-thinking) - AI planning server

## 🚀 Next Steps

1. **Star this repo** ⭐ to show support
2. **Try the GUI** at http://localhost:5173
3. **Report issues** or suggest features
4. **Join the discussion** in Issues
5. **Contribute** improvements

---

**Built with ❤️ to make AI workflows accessible to everyone**

*This project is in active development. Expect frequent updates and improvements!*

## Repository contact and professional context

Repository contact: [Robin Winters](https://github.com/RobinWinters). Robin builds native iOS software and applied AI systems, with a focus on fitness technology. [Portfolio](https://robin.ac/) · [Professional record](https://github.com/RobinWinters/RobinWinters/tree/Radpository/professional).

This contact identifies the account responsible for this public repository. It does not replace contributor, dependency or upstream credits, or establish authorship of every component. Existing licenses and acknowledgments remain applicable.
