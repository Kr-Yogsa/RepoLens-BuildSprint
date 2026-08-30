from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, HttpUrl
import re
from typing import Optional

from services.github_service import fetch_repo_details, fetch_repo_tree, fetch_file_content
from services.scanner_service import detect_entry_points, analyze_dependencies
from services.ai_service import generate_repo_analysis
from services.skillpatch_service import run_skillpatch_audit

router = APIRouter()

class AnalyzeRequest(BaseModel):
    github_url: str

class AnalyzeResponse(BaseModel):
    metadata: dict
    entry_points: list[str]
    dependencies: list[dict]
    tree_count: int
    tree: list[dict]
    ai_summary: dict
    skillpatch: dict

def parse_github_url(url: str) -> tuple[Optional[str], Optional[str]]:
    """Extracts owner and repo from a GitHub URL."""
    # Handle different URL formats: https://github.com/owner/repo or github.com/owner/repo
    pattern = r"(?:https?://)?(?:www\.)?github\.com/([^/]+)/([^/]+)/?"
    match = re.match(pattern, url)
    if match:
        owner = match.group(1)
        repo = match.group(2)
        # Remove any trailing .git
        if repo.endswith('.git'):
            repo = repo[:-4]
        return owner, repo
    return None, None

@router.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_repo(request: AnalyzeRequest):
    owner, repo = parse_github_url(request.github_url)
    if not owner or not repo:
        raise HTTPException(status_code=400, detail="Invalid GitHub URL")

    # 1. Fetch Repository Metadata
    metadata = await fetch_repo_details(owner, repo)
    if not metadata:
        raise HTTPException(status_code=404, detail="Repository not found or access denied")

    default_branch = metadata.get("default_branch", "main")

    # 2. Fetch Repository Tree
    tree_data = await fetch_repo_tree(owner, repo, default_branch)
    if not tree_data or "tree" not in tree_data:
        raise HTTPException(status_code=500, detail="Failed to fetch repository tree")

    files = tree_data["tree"]

    # 3. Detect Entry Points
    entry_points = detect_entry_points(files)

    # 4. Analyze Dependencies
    dependencies = await analyze_dependencies(files, fetch_file_content, owner, repo, default_branch)

    # 5. AI Summary Engine
    ai_summary = await generate_repo_analysis(metadata, files, dependencies, entry_points)

    # 6. SkillPatch Audit
    skillpatch = run_skillpatch_audit(metadata, files, dependencies, entry_points)

    return AnalyzeResponse(
        metadata={
            "name": metadata.get("name"),
            "full_name": metadata.get("full_name"),
            "description": metadata.get("description"),
            "stars": metadata.get("stargazers_count"),
            "language": metadata.get("language"),
            "default_branch": default_branch
        },
        entry_points=entry_points,
        dependencies=dependencies,
        tree_count=len(files),
        tree=files,
        ai_summary=ai_summary,
        skillpatch=skillpatch
    )
