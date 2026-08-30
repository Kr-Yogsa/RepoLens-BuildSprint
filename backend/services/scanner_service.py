from typing import List, Dict, Any, Optional
import json

def detect_entry_points(files: List[Dict[str, Any]]) -> List[str]:
    """Detects potential entry point files based on common naming conventions."""
    entry_point_names = {
        'main.py', 'app.py', 'index.js', 'index.ts', 'server.js', 'server.ts',
        'main.go', 'main.rs', 'App.jsx', 'App.tsx'
    }
    
    entry_points = []
    for file in files:
        if file.get("type") == "blob":
            path = file.get("path", "")
            filename = path.split("/")[-1]
            # Simple check: root level entry points or common names
            if filename in entry_point_names:
                entry_points.append(path)
                
    return entry_points

def parse_package_json(content: str) -> Dict[str, Any]:
    """Parses package.json dependencies."""
    try:
        data = json.loads(content)
        deps = {**data.get('dependencies', {}), **data.get('devDependencies', {})}
        return {"type": "npm", "dependencies": deps}
    except json.JSONDecodeError:
        return {"type": "npm", "error": "Invalid JSON"}

def parse_requirements_txt(content: str) -> Dict[str, Any]:
    """Parses requirements.txt dependencies."""
    deps = {}
    for line in content.splitlines():
        line = line.strip()
        if line and not line.startswith('#'):
            # Very basic parsing, handles simple `pkg==version` or `pkg`
            parts = line.split('==')
            pkg_name = parts[0].split('>=')[0].split('~=')[0].strip()
            version = parts[1].strip() if len(parts) > 1 else "latest"
            deps[pkg_name] = version
    return {"type": "pip", "dependencies": deps}

async def analyze_dependencies(files: List[Dict[str, Any]], fetch_file_content_fn, owner: str, repo: str, branch: str) -> List[Dict[str, Any]]:
    """Identifies dependency files and parses them."""
    dependencies_info = []
    
    for file in files:
        if file.get("type") != "blob":
            continue
            
        path = file.get("path", "")
        filename = path.split("/")[-1]
        
        # Only parse root level dependency files for simplicity, or specific ones
        if filename == "package.json":
            content = await fetch_file_content_fn(owner, repo, path, branch)
            if content:
                dependencies_info.append({
                    "file": path,
                    **parse_package_json(content)
                })
        elif filename == "requirements.txt":
            content = await fetch_file_content_fn(owner, repo, path, branch)
            if content:
                dependencies_info.append({
                    "file": path,
                    **parse_requirements_txt(content)
                })
                
    return dependencies_info
