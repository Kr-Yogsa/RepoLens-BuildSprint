import os
import json
import httpx
from typing import Dict, Any, List
from dotenv import load_dotenv

def heuristic_analysis(metadata: Dict[str, Any], entry_points: List[str], dependencies: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Fallback analysis if no AI API key is set or available, generating a rich default evaluation."""
    lang = metadata.get("language") or "Python"
    repo_name = metadata.get("name", "Repository")
    desc = metadata.get("description") or f"A software project built with {lang}."
    
    # Categorize detected dependencies
    detected_deps = []
    for d in dependencies:
        detected_deps.extend(list(d.get("dependencies", {}).keys()))
    
    deps_list = list(set(detected_deps))
    
    frontend_frameworks = [d for d in deps_list if d.lower() in ["react", "vue", "angular", "next", "tailwind", "vite"]]
    backend_frameworks = [d for d in deps_list if d.lower() in ["fastapi", "flask", "django", "express", "nest", "spring"]]
    db_techs = [d for d in deps_list if d.lower() in ["postgresql", "postgres", "mongodb", "sqlite", "redis", "mysql", "sqlalchemy", "prisma"]]
    other_deps = [d for d in deps_list if d not in frontend_frameworks + backend_frameworks + db_techs][:6]

    return {
        "projectName": repo_name,
        "summary": f"{repo_name} is a {lang}-driven application designed to address core software engineering challenges. {desc} It leverages modern ecosystem patterns to structure its codebase, cleanly separating system concerns across modular entry points.",
        "difficultyLevel": "Intermediate",
        "techStack": {
            "languages": [lang],
            "frontend": frontend_frameworks if frontend_frameworks else (["React"] if "js" in lang.lower() or "ts" in lang.lower() else []),
            "backend": backend_frameworks if backend_frameworks else ([lang] if lang else []),
            "database": db_techs if db_techs else ["Relational / NoSQL"],
            "other": other_deps if other_deps else ["Git", "REST API"]
        },
        "features": [
            {
                "title": "Modular Entry Architecture",
                "description": f"Structures application flows starting from primary entry points ({', '.join(entry_points[:3]) if entry_points else 'main scripts'})."
            },
            {
                "title": "Automated Dependency Integration",
                "description": f"Integrates key software packages including {', '.join(deps_list[:4]) if deps_list else 'standard libraries'} for robust operational flows."
            },
            {
                "title": "Scalable Code Organization",
                "description": "Cleanly decouples core operational logic, configuration parameters, and external service contracts."
            }
        ],
        "architecture": {
            "structureDescription": f"The repository uses a standard {lang} project layout. Modules and services are grouped logically to isolate state management, data access, and API/UI interfaces.",
            "dataFlow": "Incoming requests or initialization signals hit main entry points, trigger core business logic validation, and interact with dependent services or external persistence layers before returning structured outputs."
        },
        "missingComponents": [
            "Comprehensive unit and integration test suite coverage",
            "Centralized container orchestration / Docker infrastructure files",
            "Strict environment configuration validation"
        ],
        "improvementSuggestions": [
            {
                "area": "Testing & QA",
                "suggestion": "Introduce end-to-end integration tests to safeguard business logic against regression."
            },
            {
                "area": "CI/CD & Deployment",
                "suggestion": "Add GitHub Actions workflows for continuous linting, build checks, and automated deployments."
            }
        ],
        "learningRecommendations": [
            f"Master asynchronous workflows in {lang}",
            "Explore design patterns for decoupling business logic from external frameworks",
            "Implement robust error handling and structured logging middleware"
        ],
        "interviewQuestions": [
            {
                "question": f"How is the control flow initialized in {repo_name} when a request or script is executed?",
                "hint": f"Examine entry points like {entry_points[0] if entry_points else 'the primary executable'}.",
                "answer": "Execution begins at the entry script where environmental configurations are loaded, dependencies are injected, and main event loops or HTTP routers are bound."
            },
            {
                "question": "What state management or data persistence strategy is used in this project?",
                "hint": "Check dependency definitions and structural database references.",
                "answer": "The project abstracts database access through operational drivers or ORMs, managing data flow cleanly between models and application logic."
            },
            {
                "question": "How would you optimize this codebase for higher concurrency or scalability?",
                "hint": "Consider async drivers, caching layers, and decoupled worker queues.",
                "answer": "Scalability can be enhanced by introducing caching (e.g., Redis), leveraging non-blocking asynchronous IO, and breaking heavy background tasks into queue workers."
            }
        ]
    }

async def generate_repo_analysis(metadata: Dict[str, Any], tree: List[Dict[str, Any]], dependencies: List[Dict[str, Any]], entry_points: List[str]) -> Dict[str, Any]:
    """Generates an AI summary of the repository."""
    load_dotenv(override=True)
    nvidia_api_key = os.getenv("NVIDIA_API_KEY")
    gemini_api_key = os.getenv("GEMINI_API_KEY")

    if not gemini_api_key and not nvidia_api_key:
        return heuristic_analysis(metadata, entry_points, dependencies)

    # Prepare context for the prompt
    files_sample = [f["path"] for f in tree if f.get("type") == "blob"][:100]
    deps_summary = []
    for d in dependencies:
        deps_summary.extend(list(d.get("dependencies", {}).keys())[:10])

    prompt = f"""
    Analyze the following GitHub repository metadata, file structure, and dependencies.
    Return a structured JSON output representing a deep evaluation schema for the repository.
    The JSON MUST EXACTLY match this schema:
    {{
      "projectName": "Name of the project",
      "summary": "Deep, comprehensive explanation of project purpose & functionality.",
      "difficultyLevel": "Beginner | Intermediate | Advanced",
      "techStack": {{
        "languages": ["lang1", "lang2"],
        "frontend": ["react", "vue"],
        "backend": ["express", "django"],
        "database": ["postgres", "mongo"],
        "other": ["redis", "docker"]
      }},
      "features": [
        {{ "title": "Feature 1", "description": "Detailed description" }}
      ],
      "architecture": {{
        "structureDescription": "High level explanation of how files are organized",
        "dataFlow": "How data moves through the system from entry point to database"
      }},
      "missingComponents": ["Missing tests", "No error handling"],
      "improvementSuggestions": [
        {{ "area": "Security", "suggestion": "Add input validation" }}
      ],
      "learningRecommendations": ["Learn React context", "Understand async Python"],
      "interviewQuestions": [
        {{ "question": "How does X work?", "hint": "Look at file Y", "answer": "It uses Z..." }}
      ]
    }}

    Repo Name: {metadata.get('name')}
    Description: {metadata.get('description')}
    Language: {metadata.get('language')}
    Dependencies Sample: {', '.join(deps_summary)}
    Entry Points: {', '.join(entry_points)}
    Files Sample (Top 100): {', '.join(files_sample)}
    
    Ensure the output is ONLY valid JSON, no markdown formatting. Do not include ```json blocks.
    """

    try:
        if nvidia_api_key:
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    "https://integrate.api.nvidia.com/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {nvidia_api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": "meta/llama-3.1-8b-instruct",
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.2,
                        "max_tokens": 2048,
                        "response_format": {"type": "json_object"}
                    },
                    timeout=45.0
                )
                if resp.status_code == 200:
                    data = resp.json()
                    content = data["choices"][0]["message"]["content"]
                    return json.loads(content)
                else:
                    print(f"NVIDIA API Error: {resp.status_code} - {resp.text}")
        
        if gemini_api_key:
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={gemini_api_key}",
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {"response_mime_type": "application/json"}
                    },
                    timeout=30.0
                )
                if resp.status_code == 200:
                    data = resp.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                    return json.loads(text)
                else:
                     print(f"Gemini API Error: {resp.status_code} - {resp.text}")
    except Exception as e:
        print(f"AI API Error: {e}")
        
    return heuristic_analysis(metadata, entry_points, dependencies)

async def ask_repo_question(question: str, metadata: Dict[str, Any], tree: List[Dict[str, Any]], readme_content: str) -> Dict[str, Any]:
    """Answers a Q&A question about the repo using AI with a smart contextual fallback."""
    load_dotenv(override=True)
    nvidia_api_key = os.getenv("NVIDIA_API_KEY")
    gemini_api_key = os.getenv("GEMINI_API_KEY")

    files_sample = [f["path"] for f in tree if f.get("type") == "blob"][:150]
    repo_name = metadata.get("name", "Repository")
    lang = metadata.get("language") or "software"

    # Identify primary file citations based on tree
    key_files = [f for f in files_sample if any(f.endswith(ext) for ext in [".py", ".js", ".ts", ".jsx", ".tsx", ".json", "README.md", "Dockerfile"])][:5]
    if not key_files:
        key_files = files_sample[:3] if files_sample else ["README.md"]

    # Construct contextual smart fallback response
    fallback_answer = (
        f"Regarding your question '{question}' about **{repo_name}**:\n\n"
        f"**1. Core Architecture Overview**\n"
        f"This repository is primarily built around **{lang}**. "
        f"To understand how the system functions, start by reviewing the core entry points and main configuration files.\n\n"
        f"**2. Key File Explorations**\n"
        f"We recommend inspecting the following key files in the File Explorer tab:\n"
        + "".join([f"- `{f}`\n" for f in key_files]) + "\n"
        f"**3. Recommended Next Steps**\n"
        f"- Check configuration files (`package.json`, `requirements.txt`, or `.env.example`) to identify external service dependencies.\n"
        f"- Use the **File Explorer** tab to navigate the directory structure or review the **SkillPatch Audit** tab for code quality benchmarks."
    )

    fallback_response = {
        "answer": fallback_answer,
        "relevant_files": key_files
    }

    if not gemini_api_key and not nvidia_api_key:
        return fallback_response

    prompt = f"""
    You are an AI assistant answering a developer's question about a GitHub repository.
    Repo Name: {metadata.get('name')}
    Description: {metadata.get('description')}
    
    README Snippet:
    {readme_content[:1500] if readme_content else 'No README available.'}
    
    Files Sample:
    {', '.join(files_sample)}
    
    User Question: {question}
    
    Return a JSON response with:
    - "answer": (string) Your detailed answer.
    - "relevant_files": (list of strings) Up to 5 file paths from the files sample that are most relevant to the answer.
    Ensure output is ONLY valid JSON.
    """

    try:
        if nvidia_api_key:
             async with httpx.AsyncClient() as client:
                resp = await client.post(
                    "https://integrate.api.nvidia.com/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {nvidia_api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": "meta/llama-3.1-8b-instruct",
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.2,
                        "max_tokens": 1024,
                        "response_format": {"type": "json_object"}
                    },
                    timeout=30.0
                )
                if resp.status_code == 200:
                    data = resp.json()
                    content = data["choices"][0]["message"]["content"]
                    return json.loads(content)
                else:
                    print(f"NVIDIA API Error ({resp.status_code}): {resp.text}")

        if gemini_api_key:
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={gemini_api_key}",
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {"response_mime_type": "application/json"}
                    },
                    timeout=30.0
                )
                if resp.status_code == 200:
                    data = resp.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                    return json.loads(text)
                else:
                    print(f"Gemini API Error ({resp.status_code}): {resp.text}")
    except Exception as e:
        print(f"AI QA API Error: {e}")

    return fallback_response
