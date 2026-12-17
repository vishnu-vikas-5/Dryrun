import { defineCode } from "../code";
import type { AlgoInfo } from "@/components/InfoPanel";

export interface SortStep {
  array: number[];
  /** indices being compared */
  compare?: [number, number];
  /** indices just swapped / written */
  swap?: number[];
  /** indices known to be in their final place */
  sorted: number[];
  /** a highlighted index (pivot, key, current min, heap root…) */
  mark?: number;
  /** active sub-range [lo, hi] inclusive */
  range?: [number, number];
  line: number;
  note: string;
}

export interface SortAlgorithm {
  id: SortId;
  info: AlgoInfo;
  code: string;
  run: (input: number[]) => SortStep[];
}

export type SortId = "bubble" | "selection" | "insertion" | "merge" | "quick" | "heap";

class Recorder {
  steps: SortStep[] = [];
  sorted = new Set<number>();
  constructor(public a: number[]) {}
  push(line: number, note: string, extra: Partial<Omit<SortStep, "array" | "sorted" | "line" | "note">> = {}) {
    this.steps.push({ array: this.a.slice(), sorted: [...this.sorted], line, note, ...extra });
  }
  swap(i: number, j: number) {
    const t = this.a[i];
    this.a[i] = this.a[j];
    this.a[j] = t;
  }
  sortAll() {
    for (let i = 0; i < this.a.length; i++) this.sorted.add(i);
  }
}

// ---------------------------------------------------------------- bubble
const bubbleSrc = defineCode<"outer" | "cmp" | "swap" | "early" | "done">(`
def bubble_sort(a):
    n = len(a)
    for i in range(n):                          #@outer
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:                 #@cmp
                a[j], a[j + 1] = a[j + 1], a[j] #@swap
                swapped = True
        if not swapped:                         #@early
            break
    return a                                    #@done
`);

function bubble(input: number[]): SortStep[] {
  const r = new Recorder(input.slice());
  const { L } = bubbleSrc;
  const n = r.a.length;
  r.push(L.outer, "Start: walk the array, swapping neighbours that are out of order.");
  for (let i = 0; i < n; i++) {
    let swapped = false;
    for (let j = 0; j < n - 1 - i; j++) {
      r.push(L.cmp, `Compare a[${j}]=${r.a[j]} and a[${j + 1}]=${r.a[j + 1]}.`, { compare: [j, j + 1] });
      if (r.a[j] > r.a[j + 1]) {
        r.swap(j, j + 1);
        swapped = true;
        r.push(L.swap, `${r.a[j + 1]} > ${r.a[j]}, so swap them.`, { swap: [j, j + 1] });
      }
    }
    r.sorted.add(n - 1 - i);
    if (!swapped) {
      r.sortAll();
      r.push(L.early, "No swaps in this pass, so the array is sorted.");
      break;
    }
    r.push(L.outer, `Pass ${i + 1} done: the largest unsorted value bubbled to index ${n - 1 - i}.`);
  }
  r.sortAll();
  r.push(L.done, "Sorted.");
  return r.steps;
}

// ---------------------------------------------------------------- selection
const selectionSrc = defineCode<"outer" | "cmp" | "newmin" | "swap" | "done">(`
def selection_sort(a):
    n = len(a)
    for i in range(n):                  #@outer
        m = i
        for j in range(i + 1, n):
            if a[j] < a[m]:             #@cmp
                m = j                   #@newmin
        a[i], a[m] = a[m], a[i]         #@swap
    return a                            #@done
`);

function selection(input: number[]): SortStep[] {
  const r = new Recorder(input.slice());
  const { L } = selectionSrc;
  const n = r.a.length;
  for (let i = 0; i < n; i++) {
    let m = i;
    r.push(L.outer, `Find the smallest value in a[${i}..${n - 1}].`, { mark: m, range: [i, n - 1] });
    for (let j = i + 1; j < n; j++) {
      r.push(L.cmp, `Is a[${j}]=${r.a[j]} smaller than the current min ${r.a[m]}?`, { compare: [j, m], mark: m, range: [i, n - 1] });
      if (r.a[j] < r.a[m]) {
        m = j;
        r.push(L.newmin, `Yes, the new minimum is ${r.a[m]} at index ${m}.`, { mark: m, range: [i, n - 1] });
      }
    }
    r.swap(i, m);
    r.sorted.add(i);
    r.push(L.swap, m === i ? `${r.a[i]} is already in place.` : `Swap the minimum into index ${i}.`, { swap: [i, m] });
  }
  r.sortAll();
  r.push(L.done, "Sorted.");
  return r.steps;
}

// ---------------------------------------------------------------- insertion
const insertionSrc = defineCode<"outer" | "key" | "cmp" | "shift" | "place" | "done">(`
def insertion_sort(a):
    for i in range(1, len(a)):          #@outer
        key = a[i]                      #@key
        j = i - 1
        while j >= 0 and a[j] > key:    #@cmp
            a[j + 1] = a[j]             #@shift
            j -= 1
        a[j + 1] = key                  #@place
    return a                            #@done
`);

function insertion(input: number[]): SortStep[] {
  const r = new Recorder(input.slice());
  const { L } = insertionSrc;
  const n = r.a.length;
  if (n) r.sorted.add(0);
  for (let i = 1; i < n; i++) {
    const key = r.a[i];
    r.push(L.key, `Pick key = ${key} and insert it into the sorted left part.`, { mark: i, range: [0, i] });
    let j = i - 1;
    // The key travels left one slot per shift (shown as adjacent swaps).
    while (j >= 0) {
      r.push(L.cmp, `Is a[${j}]=${r.a[j]} greater than ${key}?`, { compare: [j, j + 1], mark: j + 1, range: [0, i] });
      if (r.a[j] <= key) break;
      r.swap(j, j + 1);
      r.push(L.shift, `Yes, shift ${r.a[j + 1]} one place right.`, { swap: [j, j + 1], mark: j, range: [0, i] });
      j--;
    }
    for (let k = 0; k <= i; k++) r.sorted.add(k);
    r.push(L.place, `Place ${key} at index ${j + 1}.`, { mark: j + 1, range: [0, i] });
  }
  r.sortAll();
  r.push(L.done, "Sorted.");
  return r.steps;
}

// ---------------------------------------------------------------- merge
const mergeSrc = defineCode<"base" | "split" | "merge" | "cmp" | "takeL" | "takeR" | "rest">(`
def merge_sort(a, lo, hi):
    if hi - lo <= 1:                    #@base
        return
    mid = (lo + hi) // 2                #@split
    merge_sort(a, lo, mid)
    merge_sort(a, mid, hi)
    merge(a, lo, mid, hi)               #@merge

def merge(a, lo, mid, hi):
    left, right = a[lo:mid], a[mid:hi]
    i = j = 0
    k = lo
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:         #@cmp
            a[k] = left[i]; i += 1      #@takeL
        else:
            a[k] = right[j]; j += 1     #@takeR
        k += 1
    a[k:hi] = left[i:] + right[j:]      #@rest
`);

function merge(input: number[]): SortStep[] {
  const r = new Recorder(input.slice());
  const { L } = mergeSrc;
  const n = r.a.length;
  const rec = (lo: number, hi: number) => {
    if (hi - lo <= 1) {
      r.push(L.base, `a[${lo}..${hi - 1}] has one element, already sorted.`, { range: [lo, Math.max(lo, hi - 1)] });
      return;
    }
    const mid = (lo + hi) >> 1;
    r.push(L.split, `Split a[${lo}..${hi - 1}] at ${mid}.`, { range: [lo, hi - 1], mark: mid });
    rec(lo, mid);
    rec(mid, hi);
    r.push(L.merge, `Merge a[${lo}..${mid - 1}] and a[${mid}..${hi - 1}].`, { range: [lo, hi - 1] });
    const left = r.a.slice(lo, mid);
    const right = r.a.slice(mid, hi);
    let i = 0,
      j = 0,
      k = lo;
    while (i < left.length && j < right.length) {
      r.push(L.cmp, `Compare ${left[i]} (left) with ${right[j]} (right).`, { range: [lo, hi - 1], mark: k, compare: [lo + i, mid + j].map((x) => Math.min(x, hi - 1)) as [number, number] });
      if (left[i] <= right[j]) {
        r.a[k] = left[i++];
        r.push(L.takeL, `Take ${r.a[k]} from the left half.`, { range: [lo, hi - 1], swap: [k] });
      } else {
        r.a[k] = right[j++];
        r.push(L.takeR, `Take ${r.a[k]} from the right half.`, { range: [lo, hi - 1], swap: [k] });
      }
      k++;
    }
    const rest = left.slice(i).concat(right.slice(j));
    if (rest.length) {
      const idx: number[] = [];
      for (const v of rest) {
        idx.push(k);
        r.a[k++] = v;
      }
      r.push(L.rest, "Copy the leftovers.", { range: [lo, hi - 1], swap: idx });
    }
    if (lo === 0 && hi === n) r.sortAll();
  };
  rec(0, n);
  r.sortAll();
  r.push(L.merge, "Sorted.");
  return r.steps;
}

// ---------------------------------------------------------------- quick
const quickSrc = defineCode<"base" | "part" | "pivot" | "cmp" | "swap" | "place">(`
def quick_sort(a, lo, hi):
    if lo >= hi:                        #@base
        return
    p = partition(a, lo, hi)            #@part
    quick_sort(a, lo, p - 1)
    quick_sort(a, p + 1, hi)

def partition(a, lo, hi):
    pivot = a[hi]                       #@pivot
    i = lo
    for j in range(lo, hi):
        if a[j] < pivot:                #@cmp
            a[i], a[j] = a[j], a[i]     #@swap
            i += 1
    a[i], a[hi] = a[hi], a[i]           #@place
    return i
`);

function quick(input: number[]): SortStep[] {
  const r = new Recorder(input.slice());
  const { L } = quickSrc;
  const rec = (lo: number, hi: number) => {
    if (lo >= hi) {
      if (lo === hi) r.sorted.add(lo);
      r.push(L.base, lo === hi ? `a[${lo}] alone is in place.` : "Empty range, nothing to do.", lo === hi ? { range: [lo, hi] } : {});
      return;
    }
    r.push(L.part, `Partition a[${lo}..${hi}].`, { range: [lo, hi] });
    const pivot = r.a[hi];
    r.push(L.pivot, `Pivot = ${pivot} (the last element).`, { range: [lo, hi], mark: hi });
    let i = lo;
    for (let j = lo; j < hi; j++) {
      r.push(L.cmp, `Is ${r.a[j]} < pivot ${pivot}?`, { range: [lo, hi], mark: hi, compare: [j, hi] });
      if (r.a[j] < pivot) {
        r.swap(i, j);
        r.push(L.swap, i === j ? `Yes, keep it on the left side.` : `Yes, move ${r.a[i]} to the left side.`, { range: [lo, hi], mark: hi, swap: [i, j] });
        i++;
      }
    }
    r.swap(i, hi);
    r.sorted.add(i);
    r.push(L.place, `Put the pivot at index ${i}: smaller values left, larger right.`, { range: [lo, hi], swap: [i, hi] });
    rec(lo, i - 1);
    rec(i + 1, hi);
  };
  rec(0, r.a.length - 1);
  r.sortAll();
  r.push(L.part, "Sorted.");
  return r.steps;
}

// ---------------------------------------------------------------- heap
const heapSrc = defineCode<"build" | "extract" | "sift" | "cmpL" | "cmpR" | "swap">(`
def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):   #@build
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]       #@extract
        sift_down(a, 0, end)

def sift_down(a, i, n):
    while True:
        big = i                           #@sift
        l, r = 2 * i + 1, 2 * i + 2
        if l < n and a[l] > a[big]:       #@cmpL
            big = l
        if r < n and a[r] > a[big]:       #@cmpR
            big = r
        if big == i:
            return
        a[i], a[big] = a[big], a[i]       #@swap
        i = big
`);

function heap(input: number[]): SortStep[] {
  const r = new Recorder(input.slice());
  const { L } = heapSrc;
  const n = r.a.length;
  const sift = (start: number, size: number) => {
    let i = start;
    for (;;) {
      let big = i;
      const l = 2 * i + 1,
        rr = 2 * i + 2;
      r.push(L.sift, `Sift down from index ${i}.`, { mark: i, range: [0, size - 1] });
      if (l < size) {
        r.push(L.cmpL, `Compare left child ${r.a[l]} with ${r.a[big]}.`, { compare: [l, big], mark: i, range: [0, size - 1] });
        if (r.a[l] > r.a[big]) big = l;
      }
      if (rr < size) {
        r.push(L.cmpR, `Compare right child ${r.a[rr]} with ${r.a[big]}.`, { compare: [rr, big], mark: i, range: [0, size - 1] });
        if (r.a[rr] > r.a[big]) big = rr;
      }
      if (big === i) return;
      r.swap(i, big);
      r.push(L.swap, `Swap ${r.a[big]} down and ${r.a[i]} up.`, { swap: [i, big], range: [0, size - 1] });
      i = big;
    }
  };
  for (let i = (n >> 1) - 1; i >= 0; i--) {
    r.push(L.build, `Build the max-heap: fix the subtree at index ${i}.`, { mark: i });
    sift(i, n);
  }
  for (let end = n - 1; end > 0; end--) {
    r.swap(0, end);
    r.sorted.add(end);
    r.push(L.extract, `Move the max (${r.a[end]}) to index ${end}.`, { swap: [0, end], range: [0, end - 1] });
    sift(0, end);
  }
  r.sortAll();
  r.push(L.extract, "Sorted.");
  return r.steps;
}

export const SORTS: Record<SortId, SortAlgorithm> = {
  bubble: {
    id: "bubble",
    code: bubbleSrc.code,
    run: bubble,
    info: {
      name: "Bubble sort",
      time: { best: "O(n)", average: "O(n²)", worst: "O(n²)" },
      space: "O(1)",
      explain: [
        "Walk through the array and swap each pair of neighbours that is out of order.",
        "After every pass the largest remaining value has bubbled to the end.",
        "Stop early when a whole pass makes no swaps.",
      ],
    },
  },
  selection: {
    id: "selection",
    code: selectionSrc.code,
    run: selection,
    info: {
      name: "Selection sort",
      time: { best: "O(n²)", average: "O(n²)", worst: "O(n²)" },
      space: "O(1)",
      explain: [
        "Scan the unsorted part to find its smallest value.",
        "Swap that value into the first unsorted slot.",
        "Repeat, growing the sorted prefix by one each time.",
      ],
    },
  },
  insertion: {
    id: "insertion",
    code: insertionSrc.code,
    run: insertion,
    info: {
      name: "Insertion sort",
      time: { best: "O(n)", average: "O(n²)", worst: "O(n²)" },
      space: "O(1)",
      explain: [
        "Keep the left part sorted, like a hand of cards.",
        "Take the next value and shift bigger values one place right.",
        "Drop the value into the gap. Fast on nearly sorted data.",
      ],
    },
  },
  merge: {
    id: "merge",
    code: mergeSrc.code,
    run: merge,
    info: {
      name: "Merge sort",
      time: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)" },
      space: "O(n)",
      explain: [
        "Split the array in half until each piece has one element.",
        "Merge pairs of sorted pieces by repeatedly taking the smaller front value.",
        "Each level of merging costs O(n), and there are log n levels.",
      ],
    },
  },
  quick: {
    id: "quick",
    code: quickSrc.code,
    run: quick,
    info: {
      name: "Quick sort",
      time: { best: "O(n log n)", average: "O(n log n)", worst: "O(n²)" },
      space: "O(log n)",
      explain: [
        "Pick a pivot (here the last element of the range).",
        "Partition: move smaller values left of it, larger values right of it.",
        "The pivot is now final; recursively sort the two sides.",
      ],
    },
  },
  heap: {
    id: "heap",
    code: heapSrc.code,
    run: heap,
    info: {
      name: "Heap sort",
      time: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)" },
      space: "O(1)",
      explain: [
        "Arrange the array as a max-heap: every parent is at least its children.",
        "Swap the root (the maximum) to the end and shrink the heap by one.",
        "Sift the new root down to restore the heap, then repeat.",
      ],
    },
  },
};

export const SORT_ORDER: SortId[] = ["bubble", "selection", "insertion", "merge", "quick", "heap"];

export function randomArray(n: number, min = 5, max = 100): number[] {
  return Array.from({ length: n }, () => Math.floor(min + Math.random() * (max - min + 1)));
}

/** Deterministic array for server rendering (avoids hydration mismatches). */
export function seededArray(n: number, seed = 7, min = 5, max = 100): number[] {
  let s = seed;
  return Array.from({ length: n }, () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return min + ((s >>> 8) % (max - min + 1));
  });
}
