#!/usr/bin/env bash
# The only way these skills check out, rebase or push a PR, in git and in jj repositories. All of it happens in
# a temporary git worktree. The user's checkout, index, branches, bookmarks, stashes and files never change.
#
#   start <pr>              make the worktree, detached at the PR's head, and print its path. Stops if one exists
#   rebase <pr>             rebase onto the PR's base, in the worktree, or merge the base if the PR contains merge
#                           commits. Exit 2: conflicts to resolve there
#   push <pr>               push the worktree's HEAD to the PR's head branch, after turning auto-merge off
#   leave <pr> [--discard]  remove the worktree. Without --discard it stops if something was not pushed
#
# Exit 1 with "STOP: <reason>" means nothing was pushed. Report the reason; do not push another way.
# PR_WORKTREES: the folder to put worktrees in, outside the repository. Default: the system's temporary folder.
set -u
disarmed=
fail() { echo "STOP: $*$disarmed" >&2; exit 1; }
gh() { NO_COLOR=1 CLICOLOR_FORCE=0 command gh "$@"; }

cmd=${1:-} pr=${2:-} option=${3:-}
[[ $pr =~ ^[0-9]+$ ]] || fail "usage: pr-branch.sh start|rebase|push|leave <pr number>"

# The git store: .git, or the one inside .jj when a jj repository has no .git of its own.
store=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)
top=$(git rev-parse --show-toplevel 2>/dev/null)
if jjroot=$(jj root --ignore-working-copy 2>/dev/null) && jjroot=$(cd "$jjroot" && pwd -P); then
  [[ $top/ == "$jjroot"/* ]] || store=$(jj git root --ignore-working-copy 2>/dev/null)
fi
[ -n "$store" ] || fail "not in a git repository, or in a jj repository without a git store"
parent=${PR_WORKTREES:-${TMPDIR:-/tmp}}
[[ $parent == /* ]] || parent=$PWD/$parent
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR
cd "$store" || fail "cannot open $store"

# The record lives in the worktree's own git directory: PR, head branch and repository, base branch and repository,
# the commit the PR is at, and the base commit it was rebased onto.
save() { printf '%s\n' "$pr" "$head" "$headurl" "$base" "$baseurl" "$oid" "$onto" >"$admin/pr-branch"; }
load() {
  local record field
  for record in "$store"/worktrees/*/pr-branch; do
    [ -f "$record" ] && [ "$(head -n 1 "$record")" = "$pr" ] || continue
    admin=${record%/*}
    tree=$(cat "$admin/gitdir") && tree=${tree%/.git}
    for field in pr head headurl base baseurl oid onto; do IFS= read -r "${field?}"; done <"$record"
    return 0
  done
  return 1
}
in_tree() { git -C "$tree" "$@"; }
unfinished() { [ -d "$admin/rebase-merge" ] || [ -d "$admin/rebase-apply" ] || [ -f "$admin/MERGE_HEAD" ]; }

# Prints what would be lost with the worktree. Finds the commits even if its folder is gone.
unpushed() {
  if unfinished; then echo "an unfinished rebase or merge"; fi
  if [ "$(git --git-dir="$admin" rev-parse HEAD)" != "$oid" ]; then
    echo "commits after $oid:"
    git --git-dir="$admin" log --format='%h %s' HEAD --not "$oid" ${onto:+"$onto"} --
  fi
  # The options keep the user's git configuration from hiding files.
  [ ! -d "$tree" ] || in_tree status --porcelain --untracked-files=normal --ignore-submodules=none || echo "its files cannot be read"
}

# Reads the PR and refuses a head branch that must never be pushed.
read_pr() {
  local url headrepo default host protected modify
  { read -r state; read -r nhead; read -r nbase; read -r noid; read -r cross; read -r headrepo; read -r armed; read -r modify; read -r url; } < <(
    gh pr view "$pr" --json state,headRefName,baseRefName,headRefOid,isCrossRepository,headRepository,headRepositoryOwner,autoMergeRequest,maintainerCanModify,url \
      --jq '.state, .headRefName, .baseRefName, .headRefOid, .isCrossRepository,
            "\(.headRepositoryOwner.login // "")/\(.headRepository.name // "")", (.autoMergeRequest != null), .maintainerCanModify, .url')
  [ -n "${url:-}" ] || fail "cannot read PR $pr"
  [ "$state" = OPEN ] || fail "PR $pr is $state"
  [[ $headrepo == ?*/?* ]] || fail "the head repository of PR $pr no longer exists"
  nbaseurl=${url%/pull/*}
  nheadurl=${nbaseurl%/*/*}/$headrepo
  default=$(gh repo view "$nbaseurl" --json defaultBranchRef --jq '.defaultBranchRef.name') && [ -n "$default" ] ||
    fail "cannot read the default branch of $nbaseurl"
  if [ "$cross" != true ] && { [ "$nhead" = "$nbase" ] || [ "$nhead" = "$default" ]; }; then
    fail "the head of PR $pr is $nhead, a base or default branch of the repository"
  fi
  host=${nbaseurl#*://} host=${host%%/*}
  protected=$(gh api ${host:+--hostname "$host"} "repos/$headrepo/branches/$(jq -rn --arg b "$nhead" '$b | @uri')" --jq .protected)
  [ "$protected" != true ] || fail "the head branch $nhead is protected"
  [ "$protected" = false ] || fail "cannot read whether $nhead is protected"
  nopush=
  if [ "$cross" = true ] && [ "$modify" != true ] &&
    [ "$(gh api ${host:+--hostname "$host"} "repos/$headrepo" --jq .permissions.push)" != true ]; then
    nopush="cannot push to this fork: $headrepo does not let you edit PR $pr"
  fi
  children=$(gh pr list --repo "$nheadurl" --base "$nhead" --state open --json number --jq 'map("#\(.number)") | join(" ")') ||
    fail "cannot read which PRs are based on $nhead"
}

# host/owner/name, so that https, ssh and ssh-alias URLs of one repository compare equal.
norm() {
  local u host real=
  u=$(sed -E 's#^[a-z+]+://##; s#^[^/@]*@##; s#^([^/:]+):([0-9]+/)?#\1/#; s#(\.git)?/*$##' <<<"$1")
  host=${u%%/*}
  case $1 in http* | /*) ;; *) real=$(ssh -G "$host" 2>/dev/null </dev/null | awk '$1 == "hostname" { print $2 }') ;; esac
  real=${real:-$host}
  tr '[:upper:]' '[:lower:]' <<<"${real#ssh.}${u#"$host"}"
}

# Prints the URL to fetch from and push to for <repo url>: the one of a matching remote if there is one.
# A URL and not the remote's name, so that a fetch does not move the user's remote-tracking branches.
git_url() {
  local want name host
  want=$(norm "$1")
  while read -r name; do
    [ "$(norm "$(git remote get-url "$name")")" = "$want" ] &&
      [ "$(norm "$(git remote get-url --push "$name")")" = "$want" ] && git remote get-url --push "$name" && return
  done < <(git remote)
  host=${1#*://}
  [ "$(gh config get git_protocol -h "${host%%/*}" 2>/dev/null)" = ssh ] || { echo "$1"; return; }
  gh repo view "$1" --json sshUrl --jq .sshUrl
}
# Prints the commit that <branch> of <git url> is at, after fetching it.
fetch_tip() {
  local tip
  tip=$(git ls-remote "$1" "refs/heads/$2" | awk -v ref="refs/heads/$2" '$2 == ref { print $1 }') && [ -n "$tip" ] &&
    git fetch -q --no-tags --no-write-fetch-head --recurse-submodules=no "$1" "refs/heads/$2" >&2 &&
    git cat-file -e "$tip^{commit}" && echo "$tip"
}

same_repo() { [ "$(norm "$(git remote get-url "$1" 2>/dev/null || echo "$1")")" = "$(norm "$headurl")" ]; }
# Whether <commit> has any commit of the PR that the base lacks, also as a rebased copy.
shares() {
  [ "$(git rev-list --count "$oid" --not "$basetip")" != \
    "$(git rev-list --count --left-only --cherry-pick "$oid...$1" --not "$basetip")" ]
}

# Prints "<commit> <whose>" for each local branch or jj bookmark that may belong to this PR. pr: it does.
# other: it has the name of the head branch, but follows another repository. unsure: it has only the name.
candidates() {
  local name merge from whose
  git for-each-ref --format='%(refname)' refs/heads | while read -r name; do
    whose=
    # Not %(upstream), which is empty for what gh pr checkout sets up: a URL as the remote, or refs/pull/<pr>/head.
    merge=$(git config --get "branch.${name#refs/heads/}.merge")
    from=$(git config --get "branch.${name#refs/heads/}.remote")
    case $cross:$name:$merge in
    *":refs/pull/$pr/head" | "false:refs/heads/$head:"*) whose=pr ;;
    *":refs/heads/$head") if same_repo "$from"; then whose=pr; elif [ "$name" = "refs/heads/$head" ]; then whose=other; fi ;;
    # A colocated jj repository has no upstreams in git. Its bookmark is looked at below.
    "true:refs/heads/$head:"*) if [ -n "$jjroot" ]; then whose=other; else whose=unsure; fi ;;
    esac
    [ -z "$whose" ] || echo "$(git rev-parse "$name") $whose"
  done
  [ -n "$jjroot" ] || return 0
  whose=pr
  if [ "$cross" = true ]; then
    whose=unsure
    for from in $(jj -R "$jjroot" bookmark list --ignore-working-copy -a "exact:'$head'" \
      -T 'if(remote && tracked, remote ++ "\n")' 2>/dev/null | grep -vx git); do
      if same_repo "$from"; then whose=pr; break; fi
      whose=other
    done
  fi
  # Also commits on top of the bookmark, because a bookmark does not follow them.
  jj -R "$jjroot" log --ignore-working-copy --no-graph -T "commit_id ++ \" $whose\\n\"" \
    -r "heads(bookmarks(exact:'$head') | (bookmarks(exact:'$head')::@ ~ description(exact:'')))" 2>/dev/null
}

# Lists the commits of those branches that are neither on the PR nor on its base.
local_commits() {
  local tip whose merge own
  candidates | sort -u | while read -r tip whose; do
    if [ "$whose" = pr ] || shares "$tip"; then
      git log --no-merges --cherry-pick --right-only --format='%h %s' "$oid...$tip" --not "$basetip" --
      # A merge counts if it is not what git makes of its parents by itself: a resolved conflict, or an edit.
      git rev-list --merges "$tip" --not "$oid" "$basetip" -- | while read -r merge; do
        own=$(git show --format= --remerge-diff "$merge" --) || own=unknown
        [ -z "$own" ] || git log -1 --format='%h %s (merge commit with its own changes)' "$merge" --
      done
    elif [ "$whose" = unsure ] && [ "$head" != "$base" ]; then # for a fork's main, the local main is the base's
      echo "not checked: your local $head, which shares no commit with the PR"
    fi
  done | awk '!seen[$0]++'
}

# Stops if $parent is inside a checkout or the git store of this repository. It may not exist yet.
check_parent() {
  local dir=$parent
  while [ ! -d "$dir" ]; do dir=$(dirname "$dir"); done
  dir=$(cd "$dir" && pwd -P) || fail "cannot open $parent"
  [ "$(git -C "$dir" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" != "$(git rev-parse --path-format=absolute --git-common-dir)" ] &&
    { [ -z "$jjroot" ] || [[ $dir/ != "$jjroot"/* ]]; } ||
    fail "the folder for worktrees, $parent, is inside the repository. Set PR_WORKTREES to one outside it"
}

start() {
  local lost mine record count=0
  # Never shared: the other run may be about to edit or push there.
  if load; then
    lost=$(unpushed)
    if [ -d "$tree" ] || [ -n "$lost" ]; then
      touch "$admin/pr-branch-keep" # so that leave --discard cannot drop anything in it
      fail "PR $pr already has a worktree, at $tree: another session uses it, or an earlier run left it.
${lost:-Nothing in it is unpushed.}
Do not work there, and do not remove it unless the user says that no other session uses it. Then, if all is pushed: leave $pr.
To throw away what is not pushed: git worktree remove -f -f \"$tree\""
    fi
    git worktree remove -f -f "$tree" || fail "could not clean up the worktree record of $tree"
  fi
  check_parent
  read_pr
  head=$nhead headurl=$nheadurl base=$nbase baseurl=$nbaseurl oid=$noid onto=
  [ "$(fetch_tip "$(git_url "$headurl")" "$head")" = "$oid" ] || fail "$head of $headurl is not at the PR's head $oid: it just moved, or it cannot be read"
  basetip=$(fetch_tip "$(git_url "$baseurl")" "$base") || fail "cannot read $base of $baseurl"
  mkdir -p "$parent" && tree=$(mktemp -d "${parent%/}/pr-$pr-${baseurl##*/}.XXXXXX") && tree=$(cd "$tree" && pwd -P) ||
    fail "could not make a folder in $parent"
  git -c core.hooksPath=/dev/null -c worktree.useRelativePaths=false worktree add -q --lock --detach "$tree" "$oid" >&2 ||
    { rmdir "$tree"; fail "could not make a worktree in $tree"; }
  admin=$(in_tree rev-parse --absolute-git-dir)
  save
  # Two starts at the same time: each saves first and then looks, so at most one of them goes on.
  for record in "$store"/worktrees/*/pr-branch; do
    [ "$(head -n 1 "$record" 2>/dev/null)" != "$pr" ] || count=$((count + 1))
  done
  [ "$count" = 1 ] || { git worktree remove -f -f "$tree"; fail "another session is starting on PR $pr now"; }
  mine=$(local_commits)
  echo "worktree: $tree"
  echo "RUN EVERY COMMAND FOR PR $pr IN THAT FOLDER: cd \"$tree\""
  echo "Dependencies, submodules and ignored files such as .env are not there. Install what a command needs."
  printf '%s\n' "push target: branch $head of $headurl" "base: $base $basetip" "head: $oid" "auto-merge on: $armed"
  [ -z "$nopush" ] || echo "$nopush. It is not rebased, and nothing can be pushed."
  [ -z "$children" ] || echo "open PRs based on $head: $children. It is not rebased, and only a fast-forward is pushed."
  echo "local commits not on the PR: ${mine:+(never pushed unless the user says so)
}${mine:-none}"
}

# Before a rebase or push: the worktree is clean, the PR is the one start saw, and $basetip is its base now.
check() {
  local dirty
  ! unfinished || fail "a rebase or merge is in progress in $tree"
  dirty=$(in_tree status --porcelain --untracked-files=no) || fail "git status failed in $tree"
  [ -z "$dirty" ] || fail "there are uncommitted changes in $tree"
  read_pr
  [ "$nhead $nheadurl $nbase $nbaseurl" = "$head $headurl $base $baseurl" ] ||
    fail "PR $pr changed since start: it was $head into $base, now it is $nhead into $nbase"
  basetip=$(fetch_tip "$(git_url "$baseurl")" "$base") || fail "cannot read $base of $baseurl"
}
contains() { in_tree merge-base --is-ancestor "$1" HEAD 2>/dev/null; }
# Pushing such a commit would leave the PR empty, and GitHub would close it.
landed() { in_tree merge-base --is-ancestor HEAD "$basetip"; }

rebase() {
  local before how=rebased finish="git rebase"
  check
  if contains "$basetip"; then echo "already up to date with $base"; return; fi
  if [ -n "$children" ]; then echo "not rebased: open PRs are based on $head ($children)"; return; fi
  if [ -n "$nopush" ]; then echo "not rebased: $nopush"; return; fi
  in_tree merge-base HEAD "$basetip" >/dev/null || fail "no common history with $base (is this a shallow clone?)"
  before=$(in_tree rev-parse HEAD)
  onto=$basetip
  save
  if [ -n "$(in_tree rev-list --merges -n 1 "$basetip..HEAD")" ]; then
    # A rebase drops merge commits, with every change that was made in them.
    how="merged, because the PR contains merge commits: $base is merged into it, not rebased" finish="git merge"
    in_tree merge -q --no-ff --no-edit -m "Merge branch '$base' into $head" "$basetip" >&2
  else
    in_tree -c rebase.updateRefs=false rebase -q "$basetip" >&2
  fi || {
    unfinished || fail "$finish failed in $tree"
    echo "conflicts: resolve them in $tree, run git add and GIT_EDITOR=true $finish --continue there, then push" >&2
    exit 2
  }
  # After a merge, the same tree as the base means the same thing.
  if landed || { [ "$how" != rebased ] && [ "$(in_tree rev-parse 'HEAD^{tree}')" = "$(git rev-parse "$basetip^{tree}")" ]; }; then
    in_tree checkout -q --detach "$before"
    fail "every commit of PR $pr is already on $base"
  fi
  [ "$how" = rebased ] && echo "rebased onto $base" || echo "$how"
}

# git push also moves the remote-tracking branch, which jj takes as a fetch: it then moves the user's bookmarks.
push_head() {
  local before ref old status
  before=$(git for-each-ref --format='%(refname) %(objectname)' refs/remotes)
  in_tree push --no-follow-tags --recurse-submodules=no --force-with-lease="refs/heads/$head:$oid" "$1" "$2:refs/heads/$head" >&2
  status=$?
  git for-each-ref --points-at "$2" --format='%(refname)' refs/remotes | while read -r ref; do
    old=$(awk -v ref="$ref" '$1 == ref { print $2 }' <<<"$before")
    if [ -z "$old" ]; then git update-ref -d "$ref" "$2"; else git update-ref "$ref" "$old" "$2"; fi
  done
  return $status
}

push() {
  local new url
  check
  new=$(in_tree rev-parse HEAD)
  [ "$new" != "$oid" ] || { echo "nothing to push: $oid"; return; }
  ! landed || fail "every commit of PR $pr is already on $base"
  contains "$oid" || { [ -n "$onto" ] && contains "$onto"; } || fail "HEAD is not built on the PR"
  contains "$oid" || [ -z "$children" ] || fail "not a fast-forward, and open PRs are based on $head ($children)"
  [ -z "$nopush" ] || fail "$nopush"
  url=$(git_url "$headurl")
  [ "$(fetch_tip "$url" "$head")" = "$oid" ] || fail "$head of $headurl moved since start"
  if [ "$armed" = true ]; then
    gh pr merge "$pr" --disable-auto >&2 || fail "could not turn auto-merge off"
    disarmed=" (auto-merge was turned off and is still off)"
    echo "auto-merge was on and is now off"
  fi
  push_head "$url" "$new" || fail "push rejected"
  oid=$new onto=
  save
  echo "pushed $new to $head of $headurl"
  echo "Tell the user to update their local branch, if they have one: git pull --rebase, or jj git fetch"
}

leave() {
  local lost
  load || { echo "no worktree for PR $pr"; return; }
  lost=$(unpushed)
  [ -z "$lost" ] || [ "$option" = --discard ] || fail "not pushed, so kept at $tree: $lost"
  [ -z "$lost" ] || [ ! -e "$admin/pr-branch-keep" ] || fail "another start found this worktree, so it is kept at $tree: $lost"
  [ -z "$lost" ] || echo "discarded: $lost"
  git worktree remove -f -f "$tree" || fail "could not remove $tree"
}

case $cmd in
start | leave) "$cmd" ;;
rebase | push) load || fail "run start $pr first"; "$cmd" ;;
*) fail "unknown command '$cmd'" ;;
esac
