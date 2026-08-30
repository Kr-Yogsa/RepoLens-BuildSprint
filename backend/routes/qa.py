from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import re

from services.github_service import fetch_repo_details, fetch_repo_tree, fetch_file_content
from services.ai_service import ask_repo_question
from routes.analyze import parse_github_url

router = APIRouter()

class QARequest(BaseModel):
    github_url: str
    question: str

class QAResponse(BaseModel):
    answer: str
    relevant_files: list[str]

@router.post("/api/qa", response_model=QAResponse)
async def ask_question(request: QARequest):
    owner, repo = parse_github_url(request.github_url)
    if not owner or not repo:
        raise HTTPException(status_code=400, detail="Invalid GitHub URL")

    metadata = await fetch_repo_details(owner, repo)
    if not metadata:
        raise HTTPException(status_code=404, detail="Repository not found")

    default_branch = metadata.get("default_branch", "main")
    tree_data = await fetch_repo_tree(owner, repo, default_branch)
    files = tree_data.get("tree", []) if tree_data else []

    # Attempt to fetch README for better context
    readme_content = ""
    for f in files:
        if f.get("path", "").lower() == "readme.md":
            readme_content = await fetch_file_content(owner, repo, f["path"], default_branch)
            break

    result = await ask_repo_question(request.question, metadata, files, readme_content or "")
    
    return QAResponse(
        answer=result.get("answer", "Could not generate an answer."),
        relevant_files=result.get("relevant_files", [])
    )
