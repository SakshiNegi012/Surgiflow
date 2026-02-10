def find_conflicts(surgeries):
    """
    Detect overlapping surgeries (same theatre, overlapping time).
    Returns list of tuple (s1, s2) for overlaps.
    """
    conflicts = []
    for i in range(len(surgeries)):
        for j in range(i + 1, len(surgeries)):
            s1 = surgeries[i]
            s2 = surgeries[j]
            # Only compare within the same date and theatre
            if s1['date'] == s2['date'] and s1['operation_theatre_id'] == s2['operation_theatre_id']:
                if s1['start_time'] < s2['end_time'] and s2['start_time'] < s1['end_time']:
                    conflicts.append((s1, s2))
    return conflicts

def _prio_value(p):
    return { 'emergency': 3, 'urgent': 2, 'elective': 1, 'normal': 1 }.get((p or '').lower(), 1)

def build_wait_for_graph(surgeries):
    """
    Build a simple wait-for graph (WFG) from overlapping surgeries for today.
    Node key: surgeon_name (acts as process). Edge A->B means A waits for a resource held by B.
    Rule: if two surgeries overlap in same theatre:
      - If priorities differ, lower priority waits on higher priority.
      - If equal priority, make bidirectional edges (cycle possible) to simulate contention.
    Returns adjacency dict: { node: set(neighbors) } and mapping surgeon->rows involved.
    """
    adj = {}
    involved = {}
    for s in surgeries:
        adj.setdefault(s['surgeon_name'], set())
        involved.setdefault(s['surgeon_name'], []).append(s)
    for a, b in find_conflicts(surgeries):
        pa = _prio_value(a.get('priority'))
        pb = _prio_value(b.get('priority'))
        sa = a['surgeon_name']
        sb = b['surgeon_name']
        if pa == pb:
            adj.setdefault(sa, set()).add(sb)
            adj.setdefault(sb, set()).add(sa)
        elif pa < pb:
            adj.setdefault(sa, set()).add(sb)
        else:
            adj.setdefault(sb, set()).add(sa)
    return adj, involved

def find_cycles(adj):
    """Detect cycles in directed graph using DFS. Returns list of cycles (as lists of nodes)."""
    visited = set()
    stack = []
    onstack = set()
    cycles = []

    def dfs(u):
        visited.add(u)
        stack.append(u)
        onstack.add(u)
        for v in adj.get(u, ()): 
            if v not in visited:
                dfs(v)
            elif v in onstack:
                # found a cycle; extract from stack
                try:
                    idx = stack.index(v)
                    cycles.append(stack[idx:].copy())
                except ValueError:
                    pass
        stack.pop()
        onstack.discard(u)

    for node in adj.keys():
        if node not in visited:
            dfs(node)
    # deduplicate cycles by set signature
    seen = set()
    uniq = []
    for c in cycles:
        sig = tuple(sorted(set(c)))
        if sig not in seen:
            seen.add(sig)
            uniq.append(c)
    return uniq
