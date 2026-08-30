from typing import Dict, Any, List
import random

def run_skillpatch_audit(metadata: Dict[str, Any], tree: List[Dict[str, Any]], dependencies: List[Dict[str, Any]], entry_points: List[str]) -> Dict[str, Any]:
    """
    Evaluates the repository health across 4 key metrics for the SkillPatch Code Quality Skill.
    Scores are 0-100 based on heuristics derived from repo structure and dependencies.
    """
    
    files = [f.get("path", "") for f in tree if f.get("type") == "blob"]
    
    # 1. Architecture Score (Check for modularity, services, routes, components)
    arch_keywords = ['src/', 'lib/', 'app/', 'services/', 'controllers/', 'components/', 'routes/', 'models/']
    arch_matches = sum(1 for f in files if any(kw in f for kw in arch_keywords))
    arch_score = min(100, max(20, (arch_matches / max(len(files), 1)) * 200 + 40))
    if len(files) < 5: arch_score = 50

    # 2. Documentation Score (Check for README, docs folder, comments in heuristics)
    doc_keywords = ['README', 'docs/', 'swagger', 'CONTRIBUTING', 'LICENSE']
    doc_matches = sum(1 for f in files if any(kw.lower() in f.lower() for kw in doc_keywords))
    doc_score = min(100, max(10, doc_matches * 20 + (30 if metadata.get("description") else 0)))

    # 3. Maintainability Score (Config files, CI/CD, tests, linting)
    maint_keywords = ['.github/workflows', 'tests/', 'spec.', '.eslintrc', 'prettier', 'jest', 'tox', '.dockerignore']
    maint_matches = sum(1 for f in files if any(kw in f for kw in maint_keywords))
    maint_score = min(100, max(15, maint_matches * 15 + 30))

    # 4. Dependency Health (Check if deps exist, aren't too large, standard files)
    dep_score = 50
    if dependencies:
        dep_score += 20
        # If multiple types or lots of deps, might be slightly harder to maintain, but shows structure
        total_deps = sum(len(d.get("dependencies", {})) for d in dependencies)
        if 5 < total_deps < 50:
             dep_score += 30
        elif total_deps >= 50:
             dep_score += 15 # slightly bloated maybe
    else:
        dep_score = 20 # No deps found

    # Generate insights based on scores
    findings = []
    
    if arch_score > 75:
        findings.append("Excellent modular architecture detected.")
    else:
        findings.append("Architecture could be more modular (missing standard src/ or services/ directories).")
        
    if doc_score < 50:
        findings.append("Documentation is sparse. Consider adding a comprehensive README or CONTRIBUTING guide.")
        
    if maint_score < 60:
        findings.append("Missing robust CI/CD or testing pipelines (.github/workflows, tests/).")
    else:
        findings.append("Good maintainability practices with testing/CI configurations found.")

    return {
        "scores": {
            "architecture": int(arch_score),
            "documentation": int(doc_score),
            "maintainability": int(maint_score),
            "dependency_health": int(dep_score),
        },
        "overall_score": int((arch_score + doc_score + maint_score + dep_score) / 4),
        "audit_findings": findings,
        "badge_awarded": "SkillPatch Certified" if (arch_score + doc_score + maint_score + dep_score) / 4 > 70 else "Needs Improvement"
    }
