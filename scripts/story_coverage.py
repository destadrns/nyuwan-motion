"""Check spoken evidence against executable design decisions, not art prose."""

from v2_captions import norm


def coverage(clip, rows):
    brief = clip.get("direction") or {}
    scenes = clip.get("scenes", [])
    beats = brief.get("beats", [])
    decisions = brief.get("story")
    tokens = [
        (norm(w), t)
        for row in rows
        for w, t in zip(row["text"].split(), row["times"])
        if norm(w)
    ]
    if not tokens:
        return []
    # Preserve short studies. Long dialogue needs an editorial pass even when
    # no scenes were supplied and the automatic director could guess a title.
    if decisions is None and tokens[-1][1] < 30:
        return []
    if not isinstance(decisions, list) or not decisions:
        return [
            "Map the spoken change and payoff in direction.story. See skill/references/podcast-workflow.md. Ink or art notes alone cannot deliver motion."
        ]
    issues = []
    evidence = []
    used = set()
    for j, decision in enumerate(decisions):
        tag = f"story[{j}]"
        if not isinstance(decision, dict) or not all(
            isinstance(decision.get(k), str) and decision[k].strip()
            for k in ("quote", "choice", "alternative")
        ):
            issues.append(tag + " needs a spoken quote, choice and alternative.")
            continue
        if norm(decision["choice"]) == norm(decision["alternative"]):
            issues.append(tag + " compare different mechanisms.")
        fields = [k for k in ("scene", "beat", "quiet") if k in decision]
        if len(fields) != 1:
            issues.append(tag + " reference one scene, beat or quiet interval.")
            continue
        key = fields[0]
        idx = decision[key]
        options = {"scene": scenes, "beat": beats, "quiet": brief.get("quiet", [])}[key]
        if type(idx) != int or not 0 <= idx < len(options) or (key, idx) in used:
            issues.append(tag + " missing or repeated event index.")
            continue
        used.add((key, idx))
        item = options[idx]
        if key == "quiet":
            a, b = item
        else:
            a, b = item["start"], item["end"]
            if key == "beat" and item["kind"] == "ink":
                issues.append(
                    tag
                    + " ink is a caption accent. Design the action or protect the reaction."
                )
        quote = [norm(w) for w in decision["quote"].split() if norm(w)]
        indices = [
            i
            for i, (w, t) in enumerate(tokens)
            if a - 0.35 <= t < b
            and [x for x, _ in tokens[i : i + len(quote)]] == quote
            and tokens[i + len(quote) - 1][1] < b + 0.35
        ]
        if len(quote) < 2 or not indices:
            issues.append(
                tag + " quote at least two consecutive spoken words at the event."
            )
            continue
        evidence.append(tokens[indices[0]][1])
    if not any(
        kind == "scene"
        or (kind == "beat" and beats[i]["kind"] in ("route", "flight", "location", "surround", "kinetic", "onfootage"))
        for kind, i in used
    ):
        if not (
            isinstance(brief.get("restraint"), str)
            and brief["restraint"].strip()
            and any(kind == "quiet" for kind, i in used)
        ):
            issues.append(
                "Explain why the live performance carries this story, protect its exact reaction or author a scene."
            )
    if tokens[-1][1] >= 30 and (
        len(evidence) < 2
        or evidence != sorted(evidence)
        or evidence[-1] < tokens[-1][1] * 0.65
        or evidence[0] > tokens[-1][1] * 0.5
    ):
        issues.append(
            "In dialogue order cover the setup or change and the final response. Protect a payoff with quiet instead of decorating it."
        )
    return issues
