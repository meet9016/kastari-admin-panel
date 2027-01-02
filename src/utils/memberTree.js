/**
 * Groups flat member records into a hierarchical tree (Head -> Children -> Grandchildren).
 * Cycle-safe: handles missing parents (shown as roots) and multi-generation chains.
 */
export function buildMemberTree(members = []) {
  const byMemberId = new Map()
  const childrenByParent = new Map()

  const getKey = (m) => String(m?.id || m?._id || m?.member_id || '')

  members.forEach((m) => {
    const mid = String(m?.member_id || '').trim()
    if (mid) byMemberId.set(mid, m)
  })

  const roots = []
  members.forEach((m) => {
    const mid = String(m?.member_id || '').trim()
    const pid = String(m?.parent_member_id || '').trim()
    if (pid && pid !== mid && byMemberId.has(pid)) {
      if (!childrenByParent.has(pid)) childrenByParent.set(pid, [])
      childrenByParent.get(pid).push(m)
    } else {
      roots.push(m)
    }
  })

  const countDescendants = (m, seen = new Set()) => {
    const mid = String(m?.member_id || '').trim()
    if (!mid || seen.has(mid)) return 0
    seen.add(mid)
    const kids = childrenByParent.get(mid) || []
    let total = 0
    kids.forEach((k) => {
      const kMid = String(k?.member_id || '').trim()
      if (kMid && seen.has(kMid)) return
      total += 1 + countDescendants(k, seen)
    })
    return total
  }

  const headIdsWithChildren = []
  const buildNode = (m, visited = new Set()) => {
    const id = getKey(m)
    const mid = String(m?.member_id || '').trim()
    if (mid && visited.has(mid)) return null
    const nextVisited = new Set(visited)
    if (mid) nextVisited.add(mid)

    const kids = mid
      ? (childrenByParent.get(mid) || [])
          .map((k) => buildNode(k, nextVisited))
          .filter(Boolean)
      : []

    if (kids.length > 0) headIdsWithChildren.push(id)
    const totalDescendants = countDescendants(m)

    return {
      member: m,
      key: id,
      children: kids,
      hasChildren: kids.length > 0,
      directCount: kids.length,
      totalDescendants
    }
  }

  const treeRoots = roots.map((r) => buildNode(r, new Set())).filter(Boolean)

  // Place family heads with linked members above standalone individuals while preserving relative order
  treeRoots.sort((a, b) => {
    if (a.hasChildren && !b.hasChildren) return -1
    if (!a.hasChildren && b.hasChildren) return 1
    return 0
  })

  return {
    roots: treeRoots,
    headIdsWithChildren,
    totalRoots: treeRoots.length
  }
}

/**
 * Flattens visible tree nodes according to expanded Set (used to render tree rows inside <Table>).
 */
export function flattenMemberTree(treeRoots = [], expandedIds = new Set(), forceExpandAll = false) {
  const rows = []

  const visit = (node, depth, isLastChild, branchGuides) => {
    const isExpanded = Boolean(forceExpandAll || expandedIds.has(node.key))
    rows.push({
      ...node.member,
      _treeKey: node.key,
      _depth: depth,
      _isHead: depth === 0,
      _hasChildren: node.hasChildren,
      _isExpanded: isExpanded,
      _directCount: node.directCount,
      _totalDescendants: node.totalDescendants,
      _isLastChild: isLastChild,
      _branchGuides: branchGuides
    })

    if (node.hasChildren && isExpanded) {
      const nextGuides = depth === 0 ? [] : [...branchGuides, !isLastChild]
      node.children.forEach((child, idx) => {
        visit(child, depth + 1, idx === node.children.length - 1, nextGuides)
      })
    }
  }

  treeRoots.forEach((root) => visit(root, 0, true, []))
  return rows
}
