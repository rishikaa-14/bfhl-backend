const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// YOUR DETAILS
const USER_ID = "rishikaraj_17052005";
const EMAIL_ID = "rr2261@srmist.edu.in";
const ROLL_NUMBER = "RA2311003011412";

app.post('/bfhl', (req, res) => {
  const data = req.body.data || [];

  const invalid_entries = [];
  const duplicate_edges = [];
  const seenEdges = new Set();
  const validEdges = [];

  // Validate and remove duplicates
  for (let raw of data) {
    const entry = raw.trim();
    const match = entry.match(/^([A-Z])->([A-Z])$/);

    if (!match || match[1] === match[2]) {
      invalid_entries.push(raw);
      continue;
    }

    const key = `${match[1]}->${match[2]}`;
    if (seenEdges.has(key)) {
      if (!duplicate_edges.includes(key)) duplicate_edges.push(key);
    } else {
      seenEdges.add(key);
      validEdges.push([match[1], match[2]]);
    }
  }

  // Build graph
  const parentOf = {};
  const childrenOf = {};
  const allNodes = new Set();

  for (const [p, c] of validEdges) {
    allNodes.add(p);
    allNodes.add(c);

    if (parentOf[c] === undefined) {
      parentOf[c] = p;
      if (!childrenOf[p]) childrenOf[p] = [];
      childrenOf[p].push(c);
    }
  }

  // Find connected components
  const visited = new Set();

  function getComponent(start) {
    const component = new Set();
    const queue = [start];

    while (queue.length) {
      const node = queue.shift();
      if (component.has(node)) continue;

      component.add(node);

      (childrenOf[node] || []).forEach(c => queue.push(c));
      if (parentOf[node]) queue.push(parentOf[node]);
    }
    return component;
  }

  // Detect cycle
  function hasCycle(nodes) {
    const nodeSet = new Set(nodes);
    const color = {};
    nodes.forEach(n => color[n] = 0);

    function dfs(n) {
      color[n] = 1;

      for (const child of (childrenOf[n] || [])) {
        if (!nodeSet.has(child)) continue;
        if (color[child] === 1) return true;
        if (color[child] === 0 && dfs(child)) return true;
      }

      color[n] = 2;
      return false;
    }

    return nodes.some(n => color[n] === 0 && dfs(n));
  }

  // Build tree
  function buildTree(node) {
    const obj = {};
    for (const child of (childrenOf[node] || [])) {
      obj[child] = buildTree(child);
    }
    return obj;
  }

  function getDepth(node) {
    const children = childrenOf[node] || [];
    if (children.length === 0) return 1;
    return 1 + Math.max(...children.map(getDepth));
  }

  const hierarchies = [];
  const components = [];

  for (const node of allNodes) {
    if (visited.has(node)) continue;
    const comp = getComponent(node);
    comp.forEach(n => visited.add(n));
    components.push([...comp]);
  }

  let total_trees = 0;
  let total_cycles = 0;
  let largest_tree_root = "";
  let largest_depth = 0;

  for (const comp of components) {
    const cyclic = hasCycle(comp);
    const compSet = new Set(comp);

    let roots = comp.filter(n => !parentOf[n] || !compSet.has(parentOf[n]));
    let root;

    if (roots.length === 0 || cyclic) {
      root = comp.slice().sort()[0];
    } else {
      root = roots.sort()[0];
    }

    if (cyclic) {
      total_cycles++;
      hierarchies.push({ root, tree: {}, has_cycle: true });
    } else {
      total_trees++;
      const tree = { [root]: buildTree(root) };
      const depth = getDepth(root);

      hierarchies.push({ root, tree, depth });

      if (
        depth > largest_depth ||
        (depth === largest_depth && root < largest_tree_root)
      ) {
        largest_depth = depth;
        largest_tree_root = root;
      }
    }
  }

  hierarchies.sort((a, b) => a.root.localeCompare(b.root));

  res.json({
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: ROLL_NUMBER,
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root
    }
  });
});

app.get('/', (req, res) => {
  res.send("API Running");
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));