export interface Example {
  id: string;
  title: string;
  blurb: string;
  code: string;
}

const src = (s: string) => s.replace(/^\n/, "").replace(/\s+$/, "") + "\n";

export const EXAMPLES: Example[] = [
  {
    id: "binary-search",
    title: "Binary search",
    blurb: "lo, hi and mid close in on the target in a sorted list.",
    code: src(`
def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

nums = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
print(binary_search(nums, 23))
`),
  },
  {
    id: "two-pointers",
    title: "Two pointers",
    blurb: "Find a pair that adds up to a target by moving left and right inward.",
    code: src(`
def pair_with_sum(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return left, right
        if total < target:
            left += 1
        else:
            right -= 1
    return None

nums = [1, 3, 4, 6, 8, 11, 14, 17]
print(pair_with_sum(nums, 20))
`),
  },
  {
    id: "bfs-grid",
    title: "BFS on a grid",
    blurb: "Shortest path through a maze; the grid fills with distances.",
    code: src(`
from collections import deque

grid = [
    [".", ".", ".", "#", "."],
    ["#", "#", ".", "#", "."],
    [".", ".", ".", ".", "."],
    [".", "#", "#", "#", "."],
    [".", ".", ".", "#", "."],
]
rows, cols = len(grid), len(grid[0])
dist = [[-1] * cols for _ in range(rows)]

queue = deque([(0, 0)])
dist[0][0] = 0
while queue:
    r, c = queue.popleft()
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nr, nc = r + dr, c + dc
        if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] != "#" and dist[nr][nc] == -1:
            dist[nr][nc] = dist[r][c] + 1
            queue.append((nr, nc))

print("steps to bottom-right:", dist[rows - 1][cols - 1])
`),
  },
  {
    id: "dfs-graph",
    title: "DFS on a graph",
    blurb: "Depth-first search with an explicit stack and a visited set.",
    code: src(`
graph = {
    "A": ["B", "C"],
    "B": ["D", "E"],
    "C": ["F"],
    "D": [],
    "E": ["F"],
    "F": ["G"],
    "G": [],
}

visited = set()
order = []
stack = ["A"]
while stack:
    node = stack.pop()
    if node in visited:
        continue
    visited.add(node)
    order.append(node)
    for nxt in reversed(graph[node]):
        if nxt not in visited:
            stack.append(nxt)

print(" -> ".join(order))
`),
  },
  {
    id: "tree-traversal",
    title: "Recursive tree traversal",
    blurb: "In-order traversal of a binary search tree, one call per node.",
    code: src(`
class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

root = Node(8,
            Node(3, Node(1), Node(6, Node(4), Node(7))),
            Node(10, None, Node(14, Node(13))))

result = []

def inorder(node):
    if node is None:
        return
    inorder(node.left)
    result.append(node.val)
    inorder(node.right)

inorder(root)
print(result)
`),
  },
  {
    id: "n-queens",
    title: "N-Queens",
    blurb: "Backtracking: place a queen, explore, then take it back.",
    code: src(`
n = 5
board = [["."] * n for _ in range(n)]
cols, diag1, diag2 = set(), set(), set()
solutions = 0

def place(row):
    global solutions
    if row == n:
        solutions += 1
        return True
    for col in range(n):
        if col in cols or row - col in diag1 or row + col in diag2:
            continue
        board[row][col] = "Q"
        cols.add(col); diag1.add(row - col); diag2.add(row + col)
        if place(row + 1):
            return True
        board[row][col] = "."
        cols.remove(col); diag1.remove(row - col); diag2.remove(row + col)
    return False

place(0)
print("\\n".join(" ".join(r) for r in board))
`),
  },
];

export const DEFAULT_EXAMPLE = EXAMPLES[0];
