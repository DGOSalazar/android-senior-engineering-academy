import type { Challenge, ChallengeTest } from '../types'

const t = (input: string, expected: string, call: string, expectedExpr: string): ChallengeTest => ({ input, expected, call, expectedExpr })

const TREE_NODE = `class TreeNode(var value: Int, var left: TreeNode? = null, var right: TreeNode? = null)`

export const algorithmChallenges: Challenge[] = [
  {
    id: 'two-sum', moduleId: 'algorithms', title: 'Two Sum', difficulty: 'Easy', category: 'HashMaps',
    statement: 'Given an array of integers `nums` and an integer `target`, return the indices of the two numbers that add up to `target`. Exactly one solution exists and you may not use the same element twice. Return the indices in increasing order.',
    inputSpec: '`nums: IntArray`, `target: Int`', outputSpec: '`IntArray` of two indices `[i, j]` with `i < j`.',
    constraints: ['2 ≤ nums.size ≤ 10⁴', '-10⁹ ≤ nums[i], target ≤ 10⁹', 'Exactly one valid answer'],
    examples: [{ input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] = 9' }, { input: 'nums = [3,2,4], target = 6', output: '[1,2]' }],
    starterCode: `fun twoSum(nums: IntArray, target: Int): IntArray {
    // TODO
    return intArrayOf()
}`,
    complexity: { time: 'O(n)', space: 'O(n)' },
    hints: ['A brute-force double loop is O(n²). Can you remember what you have already seen?', 'For each number `n`, the partner you need is `target - n`.', 'Store value → index in a HashMap and look up the complement before inserting the current value.'],
    solution: `fun twoSum(nums: IntArray, target: Int): IntArray {
    val seen = HashMap<Int, Int>()
    for ((i, n) in nums.withIndex()) {
        val j = seen[target - n]
        if (j != null) return intArrayOf(j, i)
        seen[n] = i
    }
    return intArrayOf()
}`,
    solutionExplanation: 'Single pass with a hash map from value to index. For each element we check whether its complement was already seen — O(1) average lookup — giving O(n) time and O(n) space. Checking before inserting prevents using the same element twice.',
    tests: [
      t('[2,7,11,15], 9', '[0, 1]', 'twoSum(intArrayOf(2, 7, 11, 15), 9).toList()', 'listOf(0, 1)'),
      t('[3,2,4], 6', '[1, 2]', 'twoSum(intArrayOf(3, 2, 4), 6).toList()', 'listOf(1, 2)'),
      t('[3,3], 6', '[0, 1]', 'twoSum(intArrayOf(3, 3), 6).toList()', 'listOf(0, 1)'),
      t('[-3,4,3,90], 0', '[0, 2]', 'twoSum(intArrayOf(-3, 4, 3, 90), 0).toList()', 'listOf(0, 2)'),
    ],
  },
  {
    id: 'best-time-stock', moduleId: 'algorithms', title: 'Best Time to Buy and Sell Stock', difficulty: 'Easy', category: 'Arrays',
    statement: 'You are given `prices` where `prices[i]` is the price of a stock on day `i`. Choose one day to buy and a later day to sell. Return the maximum profit, or 0 if no profit is possible.',
    inputSpec: '`prices: IntArray`', outputSpec: '`Int` maximum profit',
    constraints: ['1 ≤ prices.size ≤ 10⁵', '0 ≤ prices[i] ≤ 10⁴'],
    examples: [{ input: '[7,1,5,3,6,4]', output: '5', explanation: 'Buy at 1, sell at 6.' }, { input: '[7,6,4,3,1]', output: '0' }],
    starterCode: `fun maxProfit(prices: IntArray): Int {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1)' },
    hints: ['Track the minimum price seen so far.', 'At each day, the best profit selling today is `price - minSoFar`.'],
    solution: `fun maxProfit(prices: IntArray): Int {
    var minPrice = Int.MAX_VALUE
    var best = 0
    for (p in prices) {
        minPrice = minOf(minPrice, p)
        best = maxOf(best, p - minPrice)
    }
    return best
}`,
    solutionExplanation: 'One pass keeping the lowest price so far; the best sale on each day is relative to that minimum. O(n) time, O(1) space.',
    tests: [
      t('[7,1,5,3,6,4]', '5', 'maxProfit(intArrayOf(7, 1, 5, 3, 6, 4))', '5'),
      t('[7,6,4,3,1]', '0', 'maxProfit(intArrayOf(7, 6, 4, 3, 1))', '0'),
      t('[2,4,1]', '2', 'maxProfit(intArrayOf(2, 4, 1))', '2'),
      t('[5]', '0', 'maxProfit(intArrayOf(5))', '0'),
    ],
  },
  {
    id: 'product-except-self', moduleId: 'algorithms', title: 'Product of Array Except Self', difficulty: 'Medium', category: 'Arrays',
    statement: 'Return an array `answer` where `answer[i]` is the product of all elements of `nums` except `nums[i]`, **without using division**, in O(n) time.',
    inputSpec: '`nums: IntArray`', outputSpec: '`IntArray`',
    constraints: ['2 ≤ nums.size ≤ 10⁵', 'Products fit in a 32-bit Int', 'No division'],
    examples: [{ input: '[1,2,3,4]', output: '[24,12,8,6]' }, { input: '[-1,1,0,-3,3]', output: '[0,0,9,0,0]' }],
    starterCode: `fun productExceptSelf(nums: IntArray): IntArray {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1) extra (output excluded)' },
    hints: ['answer[i] = (product of everything left of i) × (product of everything right of i).', 'Fill prefix products in a first pass, then multiply by a running suffix product in a backward pass.'],
    solution: `fun productExceptSelf(nums: IntArray): IntArray {
    val result = IntArray(nums.size)
    var prefix = 1
    for (i in nums.indices) { result[i] = prefix; prefix *= nums[i] }
    var suffix = 1
    for (i in nums.indices.reversed()) { result[i] *= suffix; suffix *= nums[i] }
    return result
}`,
    solutionExplanation: 'Two passes: the forward pass stores the product of all elements to the left; the backward pass multiplies by the product of all elements to the right. Zeros are handled naturally.',
    tests: [
      t('[1,2,3,4]', '[24, 12, 8, 6]', 'productExceptSelf(intArrayOf(1, 2, 3, 4)).toList()', 'listOf(24, 12, 8, 6)'),
      t('[-1,1,0,-3,3]', '[0, 0, 9, 0, 0]', 'productExceptSelf(intArrayOf(-1, 1, 0, -3, 3)).toList()', 'listOf(0, 0, 9, 0, 0)'),
      t('[2,3]', '[3, 2]', 'productExceptSelf(intArrayOf(2, 3)).toList()', 'listOf(3, 2)'),
    ],
  },
  {
    id: 'group-anagrams', moduleId: 'algorithms', title: 'Group Anagrams', difficulty: 'Medium', category: 'HashMaps',
    statement: 'Group the strings that are anagrams of each other. The order of groups and of words inside groups does not matter.',
    inputSpec: '`strs: List<String>` (lowercase letters)', outputSpec: '`List<List<String>>`',
    constraints: ['1 ≤ strs.size ≤ 10⁴', '0 ≤ strs[i].length ≤ 100'],
    examples: [{ input: '["eat","tea","tan","ate","nat","bat"]', output: '[["bat"],["nat","tan"],["ate","eat","tea"]]' }],
    starterCode: `fun groupAnagrams(strs: List<String>): List<List<String>> {
    TODO()
}`,
    complexity: { time: 'O(n · k log k) with sorted keys, or O(n · k) with counting keys', space: 'O(n · k)' },
    hints: ['Anagrams share the same multiset of characters.', 'Use a canonical key: sorted characters, or a 26-letter count.', '`groupBy` does most of the work in Kotlin.'],
    solution: `fun groupAnagrams(strs: List<String>): List<List<String>> =
    strs.groupBy { s -> s.toCharArray().sorted().joinToString("") }.values.toList()`,
    solutionExplanation: 'Each word maps to a canonical key (its sorted characters); `groupBy` buckets words by key. For long words a counting key (`IntArray(26)` → string) avoids the sort.',
    tests: [
      t('["eat","tea","tan","ate","nat","bat"]', '[[ate, eat, tea], [bat], [nat, tan]] (normalized)',
        'groupAnagrams(listOf("eat", "tea", "tan", "ate", "nat", "bat")).map { it.sorted() }.sortedBy { it.joinToString() }',
        'listOf(listOf("ate", "eat", "tea"), listOf("bat"), listOf("nat", "tan")).sortedBy { it.joinToString() }'),
      t('[""]', '[[""]]', 'groupAnagrams(listOf("")).map { it.sorted() }', 'listOf(listOf(""))'),
      t('["a"]', '[["a"]]', 'groupAnagrams(listOf("a")).map { it.sorted() }', 'listOf(listOf("a"))'),
    ],
  },
  {
    id: 'first-unique-char', moduleId: 'algorithms', title: 'First Unique Character', difficulty: 'Easy', category: 'Strings',
    statement: 'Given a string `s`, return the index of the first non-repeating character, or `-1` if none exists.',
    inputSpec: '`s: String` (lowercase letters)', outputSpec: '`Int`',
    constraints: ['1 ≤ s.length ≤ 10⁵'],
    examples: [{ input: '"leetcode"', output: '0' }, { input: '"loveleetcode"', output: '2' }, { input: '"aabb"', output: '-1' }],
    starterCode: `fun firstUniqChar(s: String): Int {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1) (26 letters)' },
    hints: ['Count occurrences first, then scan again.'],
    solution: `fun firstUniqChar(s: String): Int {
    val counts = IntArray(26)
    for (c in s) counts[c - 'a']++
    return s.indices.firstOrNull { counts[s[it] - 'a'] == 1 } ?: -1
}`,
    solutionExplanation: 'Two passes: count characters with a fixed-size array, then return the first index whose count is 1.',
    tests: [
      t('"leetcode"', '0', 'firstUniqChar("leetcode")', '0'),
      t('"loveleetcode"', '2', 'firstUniqChar("loveleetcode")', '2'),
      t('"aabb"', '-1', 'firstUniqChar("aabb")', '-1'),
    ],
  },
  {
    id: 'valid-anagram', moduleId: 'algorithms', title: 'Valid Anagram', difficulty: 'Easy', category: 'Strings',
    statement: 'Return `true` if `t` is an anagram of `s`.',
    inputSpec: '`s: String`, `t: String`', outputSpec: '`Boolean`',
    constraints: ['1 ≤ length ≤ 5 · 10⁴', 'Lowercase English letters'],
    examples: [{ input: 's = "anagram", t = "nagaram"', output: 'true' }, { input: 's = "rat", t = "car"', output: 'false' }],
    starterCode: `fun isAnagram(s: String, t: String): Boolean {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1)' },
    hints: ['Different lengths can never be anagrams.', 'Increment counts for s, decrement for t; all counts must end at zero.'],
    solution: `fun isAnagram(s: String, t: String): Boolean {
    if (s.length != t.length) return false
    val counts = IntArray(26)
    for (i in s.indices) { counts[s[i] - 'a']++; counts[t[i] - 'a']-- }
    return counts.all { it == 0 }
}`,
    solutionExplanation: 'A single counting array tracks the difference between the two strings; O(n) time and constant space.',
    tests: [
      t('"anagram", "nagaram"', 'true', 'isAnagram("anagram", "nagaram")', 'true'),
      t('"rat", "car"', 'false', 'isAnagram("rat", "car")', 'false'),
      t('"ab", "a"', 'false', 'isAnagram("ab", "a")', 'false'),
    ],
  },
  {
    id: 'valid-palindrome', moduleId: 'algorithms', title: 'Valid Palindrome', difficulty: 'Easy', category: 'Two Pointers',
    statement: 'A phrase is a palindrome if, after lowercasing and removing all non-alphanumeric characters, it reads the same forwards and backwards. Return whether `s` is a palindrome. Solve it in O(1) extra space.',
    inputSpec: '`s: String`', outputSpec: '`Boolean`',
    constraints: ['1 ≤ s.length ≤ 2 · 10⁵'],
    examples: [{ input: '"A man, a plan, a canal: Panama"', output: 'true' }, { input: '"race a car"', output: 'false' }],
    starterCode: `fun isPalindrome(s: String): Boolean {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1)' },
    hints: ['Use two indices moving towards each other.', 'Skip characters where `!c.isLetterOrDigit()`.'],
    solution: `fun isPalindrome(s: String): Boolean {
    var i = 0
    var j = s.lastIndex
    while (i < j) {
        when {
            !s[i].isLetterOrDigit() -> i++
            !s[j].isLetterOrDigit() -> j--
            s[i].lowercaseChar() != s[j].lowercaseChar() -> return false
            else -> { i++; j-- }
        }
    }
    return true
}`,
    solutionExplanation: 'Two pointers skip non-alphanumeric characters and compare case-insensitively, avoiding the O(n) filtered copy.',
    tests: [
      t('"A man, a plan, a canal: Panama"', 'true', 'isPalindrome("A man, a plan, a canal: Panama")', 'true'),
      t('"race a car"', 'false', 'isPalindrome("race a car")', 'false'),
      t('" "', 'true', 'isPalindrome(" ")', 'true'),
      t('"0P"', 'false', 'isPalindrome("0P")', 'false'),
    ],
  },
  {
    id: 'container-most-water', moduleId: 'algorithms', title: 'Container With Most Water', difficulty: 'Medium', category: 'Two Pointers',
    statement: 'Given `height`, choose two lines that together with the x-axis form a container holding the most water. Return the maximum area.',
    inputSpec: '`height: IntArray`', outputSpec: '`Int`',
    constraints: ['2 ≤ height.size ≤ 10⁵', '0 ≤ height[i] ≤ 10⁴'],
    examples: [{ input: '[1,8,6,2,5,4,8,3,7]', output: '49' }, { input: '[1,1]', output: '1' }],
    starterCode: `fun maxArea(height: IntArray): Int {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1)' },
    hints: ['Start with the widest container (both ends).', 'Moving the taller line inward can never increase the area — move the shorter one.'],
    solution: `fun maxArea(height: IntArray): Int {
    var l = 0
    var r = height.lastIndex
    var best = 0
    while (l < r) {
        best = maxOf(best, minOf(height[l], height[r]) * (r - l))
        if (height[l] < height[r]) l++ else r--
    }
    return best
}`,
    solutionExplanation: 'Area is limited by the shorter line. Moving the taller pointer inward only reduces width without raising the limit, so we always move the shorter one — each step discards a line that cannot be part of a better answer.',
    tests: [
      t('[1,8,6,2,5,4,8,3,7]', '49', 'maxArea(intArrayOf(1, 8, 6, 2, 5, 4, 8, 3, 7))', '49'),
      t('[1,1]', '1', 'maxArea(intArrayOf(1, 1))', '1'),
      t('[4,3,2,1,4]', '16', 'maxArea(intArrayOf(4, 3, 2, 1, 4))', '16'),
    ],
  },
  {
    id: 'longest-substring-no-repeat', moduleId: 'algorithms', title: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', category: 'Sliding Window',
    statement: 'Return the length of the longest substring of `s` that contains no repeated characters.',
    inputSpec: '`s: String`', outputSpec: '`Int`',
    constraints: ['0 ≤ s.length ≤ 5 · 10⁴'],
    examples: [{ input: '"abcabcbb"', output: '3', explanation: '"abc"' }, { input: '"pwwkew"', output: '3', explanation: '"wke"' }],
    starterCode: `fun lengthOfLongestSubstring(s: String): Int {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(min(n, alphabet))' },
    hints: ['Maintain a window [left, right] with no duplicates.', 'Remember the last index of each character; when you see a repeat inside the window, jump `left` past it.'],
    solution: `fun lengthOfLongestSubstring(s: String): Int {
    val last = HashMap<Char, Int>()
    var left = 0
    var best = 0
    for ((right, c) in s.withIndex()) {
        val prev = last[c]
        if (prev != null && prev >= left) left = prev + 1
        last[c] = right
        best = maxOf(best, right - left + 1)
    }
    return best
}`,
    solutionExplanation: 'Variable-size sliding window. The map of last positions lets `left` jump directly instead of shrinking one by one, so every character is processed once.',
    tests: [
      t('"abcabcbb"', '3', 'lengthOfLongestSubstring("abcabcbb")', '3'),
      t('"bbbbb"', '1', 'lengthOfLongestSubstring("bbbbb")', '1'),
      t('"pwwkew"', '3', 'lengthOfLongestSubstring("pwwkew")', '3'),
      t('""', '0', 'lengthOfLongestSubstring("")', '0'),
      t('"abba"', '2', 'lengthOfLongestSubstring("abba")', '2'),
    ],
  },
  {
    id: 'max-sum-window', moduleId: 'algorithms', title: 'Maximum Sum Subarray of Size K', difficulty: 'Easy', category: 'Sliding Window',
    statement: 'Return the maximum sum of any contiguous subarray of exactly `k` elements.',
    inputSpec: '`nums: IntArray`, `k: Int`', outputSpec: '`Int`',
    constraints: ['1 ≤ k ≤ nums.size ≤ 10⁵'],
    examples: [{ input: 'nums = [2,1,5,1,3,2], k = 3', output: '9', explanation: '[5,1,3]' }],
    starterCode: `fun maxSumOfK(nums: IntArray, k: Int): Int {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1)' },
    hints: ['Compute the first window sum, then slide: add the entering element, subtract the leaving one.'],
    solution: `fun maxSumOfK(nums: IntArray, k: Int): Int {
    var window = 0
    for (i in 0 until k) window += nums[i]
    var best = window
    for (i in k until nums.size) {
        window += nums[i] - nums[i - k]
        best = maxOf(best, window)
    }
    return best
}`,
    solutionExplanation: 'Fixed-size sliding window: each step updates the sum in O(1) instead of re-summing k elements.',
    tests: [
      t('[2,1,5,1,3,2], 3', '9', 'maxSumOfK(intArrayOf(2, 1, 5, 1, 3, 2), 3)', '9'),
      t('[2,3,4,1,5], 2', '7', 'maxSumOfK(intArrayOf(2, 3, 4, 1, 5), 2)', '7'),
      t('[-1,-2,-3], 1', '-1', 'maxSumOfK(intArrayOf(-1, -2, -3), 1)', '-1'),
    ],
  },
  {
    id: 'binary-search', moduleId: 'algorithms', title: 'Binary Search', difficulty: 'Easy', category: 'Binary Search',
    statement: 'Given a sorted array of distinct integers and a `target`, return its index or `-1`. Must run in O(log n).',
    inputSpec: '`nums: IntArray` (sorted ascending), `target: Int`', outputSpec: '`Int`',
    constraints: ['1 ≤ nums.size ≤ 10⁴', 'All values distinct'],
    examples: [{ input: 'nums = [-1,0,3,5,9,12], target = 9', output: '4' }, { input: 'target = 2', output: '-1' }],
    starterCode: `fun search(nums: IntArray, target: Int): Int {
    TODO()
}`,
    complexity: { time: 'O(log n)', space: 'O(1)' },
    hints: ['Keep an invariant: if the target exists, it is within [lo, hi].', 'Use `lo + (hi - lo) / 2` to avoid overflow.'],
    solution: `fun search(nums: IntArray, target: Int): Int {
    var lo = 0
    var hi = nums.lastIndex
    while (lo <= hi) {
        val mid = lo + (hi - lo) / 2
        when {
            nums[mid] == target -> return mid
            nums[mid] < target -> lo = mid + 1
            else -> hi = mid - 1
        }
    }
    return -1
}`,
    solutionExplanation: 'Classic closed-interval binary search; every iteration discards half the remaining range and always makes progress.',
    tests: [
      t('[-1,0,3,5,9,12], 9', '4', 'search(intArrayOf(-1, 0, 3, 5, 9, 12), 9)', '4'),
      t('[-1,0,3,5,9,12], 2', '-1', 'search(intArrayOf(-1, 0, 3, 5, 9, 12), 2)', '-1'),
      t('[5], 5', '0', 'search(intArrayOf(5), 5)', '0'),
    ],
  },
  {
    id: 'search-rotated', moduleId: 'algorithms', title: 'Search in Rotated Sorted Array', difficulty: 'Medium', category: 'Binary Search',
    statement: 'A sorted array of distinct integers was rotated at an unknown pivot (e.g. `[0,1,2,4,5,6,7]` → `[4,5,6,7,0,1,2]`). Return the index of `target` or `-1` in O(log n).',
    inputSpec: '`nums: IntArray`, `target: Int`', outputSpec: '`Int`',
    constraints: ['1 ≤ nums.size ≤ 5000', 'Distinct values'],
    examples: [{ input: 'nums = [4,5,6,7,0,1,2], target = 0', output: '4' }, { input: 'target = 3', output: '-1' }],
    starterCode: `fun searchRotated(nums: IntArray, target: Int): Int {
    TODO()
}`,
    complexity: { time: 'O(log n)', space: 'O(1)' },
    hints: ['At any mid, at least one half ([lo..mid] or [mid..hi]) is sorted.', 'Check whether the target lies within the sorted half to decide which side to keep.'],
    solution: `fun searchRotated(nums: IntArray, target: Int): Int {
    var lo = 0
    var hi = nums.lastIndex
    while (lo <= hi) {
        val mid = lo + (hi - lo) / 2
        if (nums[mid] == target) return mid
        if (nums[lo] <= nums[mid]) { // left half sorted
            if (target >= nums[lo] && target < nums[mid]) hi = mid - 1 else lo = mid + 1
        } else { // right half sorted
            if (target > nums[mid] && target <= nums[hi]) lo = mid + 1 else hi = mid - 1
        }
    }
    return -1
}`,
    solutionExplanation: 'Binary search with an extra decision: identify the sorted half, test whether the target is inside its range, and discard the other half.',
    tests: [
      t('[4,5,6,7,0,1,2], 0', '4', 'searchRotated(intArrayOf(4, 5, 6, 7, 0, 1, 2), 0)', '4'),
      t('[4,5,6,7,0,1,2], 3', '-1', 'searchRotated(intArrayOf(4, 5, 6, 7, 0, 1, 2), 3)', '-1'),
      t('[1], 0', '-1', 'searchRotated(intArrayOf(1), 0)', '-1'),
      t('[3,1], 1', '1', 'searchRotated(intArrayOf(3, 1), 1)', '1'),
    ],
  },
  {
    id: 'valid-parentheses', moduleId: 'algorithms', title: 'Valid Parentheses', difficulty: 'Easy', category: 'Stacks',
    statement: 'Given a string containing only `()[]{}`, determine whether brackets are closed by the same type in the correct order.',
    inputSpec: '`s: String`', outputSpec: '`Boolean`',
    constraints: ['1 ≤ s.length ≤ 10⁴'],
    examples: [{ input: '"()[]{}"', output: 'true' }, { input: '"(]"', output: 'false' }, { input: '"{[]}"', output: 'true' }],
    starterCode: `fun isValid(s: String): Boolean {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(n)' },
    hints: ['Push opening brackets; on a closing bracket the top must be its matching opener.', 'Use `ArrayDeque<Char>`; the stack must be empty at the end.'],
    solution: `fun isValid(s: String): Boolean {
    val pairs = mapOf(')' to '(', ']' to '[', '}' to '{')
    val stack = ArrayDeque<Char>()
    for (c in s) {
        val opener = pairs[c]
        if (opener == null) stack.addLast(c)
        else if (stack.removeLastOrNull() != opener) return false
    }
    return stack.isEmpty()
}`,
    solutionExplanation: 'A stack mirrors nesting. Any mismatch or leftover opener makes the string invalid.',
    tests: [
      t('"()[]{}"', 'true', 'isValid("()[]{}")', 'true'),
      t('"(]"', 'false', 'isValid("(]")', 'false'),
      t('"([)]"', 'false', 'isValid("([)]")', 'false'),
      t('"{[]}"', 'true', 'isValid("{[]}")', 'true'),
      t('"(("', 'false', 'isValid("((")', 'false'),
    ],
  },
  {
    id: 'daily-temperatures', moduleId: 'algorithms', title: 'Daily Temperatures', difficulty: 'Medium', category: 'Stacks',
    statement: 'For each day, return how many days you have to wait for a warmer temperature (0 if never).',
    inputSpec: '`temperatures: IntArray`', outputSpec: '`IntArray`',
    constraints: ['1 ≤ size ≤ 10⁵', '30 ≤ t ≤ 100'],
    examples: [{ input: '[73,74,75,71,69,72,76,73]', output: '[1,1,4,2,1,1,0,0]' }],
    starterCode: `fun dailyTemperatures(temperatures: IntArray): IntArray {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(n)' },
    hints: ['Keep a stack of indices with decreasing temperatures (monotonic stack).', 'When a warmer day arrives, pop all colder indices and fill their answers.'],
    solution: `fun dailyTemperatures(temperatures: IntArray): IntArray {
    val answer = IntArray(temperatures.size)
    val stack = ArrayDeque<Int>() // indices, temps decreasing
    for (i in temperatures.indices) {
        while (stack.isNotEmpty() && temperatures[stack.last()] < temperatures[i]) {
            val j = stack.removeLast()
            answer[j] = i - j
        }
        stack.addLast(i)
    }
    return answer
}`,
    solutionExplanation: 'Each index is pushed and popped at most once, so the monotonic stack runs in O(n).',
    tests: [
      t('[73,74,75,71,69,72,76,73]', '[1, 1, 4, 2, 1, 1, 0, 0]', 'dailyTemperatures(intArrayOf(73, 74, 75, 71, 69, 72, 76, 73)).toList()', 'listOf(1, 1, 4, 2, 1, 1, 0, 0)'),
      t('[30,40,50,60]', '[1, 1, 1, 0]', 'dailyTemperatures(intArrayOf(30, 40, 50, 60)).toList()', 'listOf(1, 1, 1, 0)'),
      t('[30,60,90]', '[1, 1, 0]', 'dailyTemperatures(intArrayOf(30, 60, 90)).toList()', 'listOf(1, 1, 0)'),
    ],
  },
  {
    id: 'queue-with-stacks', moduleId: 'algorithms', title: 'Implement Queue Using Stacks', difficulty: 'Easy', category: 'Queues',
    statement: 'Implement a FIFO queue `MyQueue` using only two stacks (use `ArrayDeque` but only `addLast`/`removeLast`/`last`/`isEmpty`). Support `push`, `pop`, `peek`, `empty` with amortized O(1) operations.',
    inputSpec: 'Method calls', outputSpec: 'Return values of pop/peek/empty',
    constraints: ['pop/peek are only called on a non-empty queue'],
    examples: [{ input: 'push(1), push(2), peek(), pop(), empty()', output: '1, 1, false' }],
    starterCode: `class MyQueue {
    fun push(x: Int) { TODO() }
    fun pop(): Int = TODO()
    fun peek(): Int = TODO()
    fun empty(): Boolean = TODO()
}`,
    complexity: { time: 'Amortized O(1) per operation', space: 'O(n)' },
    hints: ['Use an `inbox` stack for pushes and an `outbox` stack for pops.', 'Only when the outbox is empty, move everything from inbox to outbox (reversing order).'],
    solution: `class MyQueue {
    private val inbox = ArrayDeque<Int>()
    private val outbox = ArrayDeque<Int>()
    fun push(x: Int) { inbox.addLast(x) }
    fun pop(): Int { shift(); return outbox.removeLast() }
    fun peek(): Int { shift(); return outbox.last() }
    fun empty(): Boolean = inbox.isEmpty() && outbox.isEmpty()
    private fun shift() { if (outbox.isEmpty()) while (inbox.isNotEmpty()) outbox.addLast(inbox.removeLast()) }
}`,
    solutionExplanation: 'Each element moves from inbox to outbox at most once, so the amortized cost per operation is O(1).',
    tests: [
      t('push 1, push 2, peek, pop, empty', '[1, 1, false]', 'MyQueue().run { push(1); push(2); listOf<Any>(peek(), pop(), empty()) }', 'listOf<Any>(1, 1, false)'),
      t('push 1..3, pop×3, empty', '[1, 2, 3, true]', 'MyQueue().run { push(1); push(2); push(3); listOf<Any>(pop(), pop(), pop(), empty()) }', 'listOf<Any>(1, 2, 3, true)'),
      t('interleaved', '[1, 2, 3]', 'MyQueue().run { push(1); push(2); val a = pop(); push(3); listOf(a, pop(), pop()) }', 'listOf(1, 2, 3)'),
    ],
  },
  {
    id: 'moving-average', moduleId: 'algorithms', title: 'Moving Average from Data Stream', difficulty: 'Easy', category: 'Queues',
    statement: 'Implement `MovingAverage(size)` whose `next(value)` returns the average of the last `size` values (or fewer, at the start).',
    inputSpec: '`size: Int`, then calls to `next(value: Int)`', outputSpec: '`Double` averages',
    constraints: ['1 ≤ size ≤ 1000'],
    examples: [{ input: 'MovingAverage(3): next(1), next(10), next(3), next(5)', output: '1.0, 5.5, 4.666…, 6.0' }],
    starterCode: `class MovingAverage(private val size: Int) {
    fun next(value: Int): Double = TODO()
}`,
    complexity: { time: 'O(1) per call', space: 'O(size)' },
    hints: ['Keep a queue of the window and a running sum.', 'When the queue exceeds `size`, remove the oldest and subtract it.'],
    solution: `class MovingAverage(private val size: Int) {
    private val window = ArrayDeque<Int>()
    private var sum = 0L
    fun next(value: Int): Double {
        window.addLast(value); sum += value
        if (window.size > size) sum -= window.removeFirst()
        return sum.toDouble() / window.size
    }
}`,
    solutionExplanation: 'A queue holds the window; the running sum avoids re-summing, giving O(1) per call.',
    tests: [
      t('size 3: 1, 10, 3, 5', '[1.0, 5.5, 4.666…, 6.0]', 'MovingAverage(3).run { listOf(next(1), next(10), next(3), next(5)) }', 'listOf(1.0, 5.5, 14.0 / 3, 6.0)'),
      t('size 1: 4, 7', '[4.0, 7.0]', 'MovingAverage(1).run { listOf(next(4), next(7)) }', 'listOf(4.0, 7.0)'),
    ],
  },
  {
    id: 'max-depth-tree', moduleId: 'algorithms', title: 'Maximum Depth of Binary Tree', difficulty: 'Easy', category: 'Trees',
    statement: 'Return the maximum depth (number of nodes along the longest root-to-leaf path) of a binary tree.',
    inputSpec: '`root: TreeNode?`', outputSpec: '`Int`',
    constraints: ['0 ≤ nodes ≤ 10⁴'],
    examples: [{ input: '[3,9,20,null,null,15,7]', output: '3' }],
    starterCode: `${TREE_NODE}

fun maxDepth(root: TreeNode?): Int {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(h) recursion stack' },
    hints: ['Depth of an empty tree is 0.', 'Depth = 1 + max(depth(left), depth(right)).'],
    solution: `${TREE_NODE}

fun maxDepth(root: TreeNode?): Int =
    if (root == null) 0 else 1 + maxOf(maxDepth(root.left), maxDepth(root.right))`,
    solutionExplanation: 'Post-order recursion: each node\'s depth depends on its children. For very deep trees, a BFS with a queue avoids stack overflow.',
    tests: [
      t('[3,9,20,null,null,15,7]', '3', 'maxDepth(TreeNode(3, TreeNode(9), TreeNode(20, TreeNode(15), TreeNode(7))))', '3'),
      t('[]', '0', 'maxDepth(null)', '0'),
      t('[1,null,2]', '2', 'maxDepth(TreeNode(1, null, TreeNode(2)))', '2'),
    ],
  },
  {
    id: 'validate-bst', moduleId: 'algorithms', title: 'Validate Binary Search Tree', difficulty: 'Medium', category: 'Trees',
    statement: 'Determine if a binary tree is a valid BST: every node\'s left subtree holds only smaller values and right subtree only larger values (strictly).',
    inputSpec: '`root: TreeNode?`', outputSpec: '`Boolean`',
    constraints: ['1 ≤ nodes ≤ 10⁴', 'Values fit in Int'],
    examples: [{ input: '[2,1,3]', output: 'true' }, { input: '[5,1,4,null,null,3,6]', output: 'false' }],
    starterCode: `${TREE_NODE}

fun isValidBST(root: TreeNode?): Boolean {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(h)' },
    hints: ['Checking only parent vs child is not enough — a node deep in the right subtree must still be greater than the root.', 'Pass down (min, max) bounds; use Long to avoid Int edge cases.'],
    solution: `${TREE_NODE}

fun isValidBST(root: TreeNode?): Boolean {
    fun valid(n: TreeNode?, low: Long, high: Long): Boolean =
        n == null || (n.value > low && n.value < high &&
            valid(n.left, low, n.value.toLong()) && valid(n.right, n.value.toLong(), high))
    return valid(root, Long.MIN_VALUE, Long.MAX_VALUE)
}`,
    solutionExplanation: 'Each node must fall within an open interval inherited from its ancestors. Using Long bounds handles nodes equal to Int.MIN_VALUE/MAX_VALUE.',
    tests: [
      t('[2,1,3]', 'true', 'isValidBST(TreeNode(2, TreeNode(1), TreeNode(3)))', 'true'),
      t('[5,1,4,null,null,3,6]', 'false', 'isValidBST(TreeNode(5, TreeNode(1), TreeNode(4, TreeNode(3), TreeNode(6))))', 'false'),
      t('[5,4,6,null,null,3,7]', 'false (3 < 5 in right subtree)', 'isValidBST(TreeNode(5, TreeNode(4), TreeNode(6, TreeNode(3), TreeNode(7))))', 'false'),
      t('[2147483647]', 'true', 'isValidBST(TreeNode(Int.MAX_VALUE))', 'true'),
    ],
  },
  {
    id: 'subsets', moduleId: 'algorithms', title: 'Subsets (Power Set)', difficulty: 'Medium', category: 'Recursion',
    statement: 'Given distinct integers, return all possible subsets. Order does not matter.',
    inputSpec: '`nums: IntArray`', outputSpec: '`List<List<Int>>`',
    constraints: ['1 ≤ nums.size ≤ 10', 'Distinct values'],
    examples: [{ input: '[1,2,3]', output: '[[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]' }],
    starterCode: `fun subsets(nums: IntArray): List<List<Int>> {
    TODO()
}`,
    complexity: { time: 'O(n · 2ⁿ)', space: 'O(n) recursion + output' },
    hints: ['For each element you either include it or not.', 'Backtracking: add current path to results, then try extending with each later element.'],
    solution: `fun subsets(nums: IntArray): List<List<Int>> {
    val result = mutableListOf<List<Int>>()
    val path = ArrayList<Int>()
    fun backtrack(start: Int) {
        result += path.toList()
        for (i in start until nums.size) {
            path += nums[i]
            backtrack(i + 1)
            path.removeAt(path.lastIndex)
        }
    }
    backtrack(0)
    return result
}`,
    solutionExplanation: 'Backtracking generates each subset exactly once by only extending with later indices. There are 2ⁿ subsets, each copied in O(n).',
    tests: [
      t('[1,2,3]', '8 subsets (normalized)',
        'subsets(intArrayOf(1, 2, 3)).map { it.sorted() }.sortedWith(compareBy<List<Int>>({ it.size }, { it.joinToString() }))',
        'listOf(emptyList<Int>(), listOf(1), listOf(2), listOf(3), listOf(1, 2), listOf(1, 3), listOf(2, 3), listOf(1, 2, 3)).sortedWith(compareBy<List<Int>>({ it.size }, { it.joinToString() }))'),
      t('[0]', '[[], [0]]', 'subsets(intArrayOf(0)).map { it.sorted() }.sortedBy { it.size }', 'listOf(emptyList<Int>(), listOf(0))'),
    ],
  },
  {
    id: 'climbing-stairs', moduleId: 'algorithms', title: 'Climbing Stairs', difficulty: 'Easy', category: 'Recursion',
    statement: 'You can climb 1 or 2 steps at a time. In how many distinct ways can you reach the top of `n` steps?',
    inputSpec: '`n: Int`', outputSpec: '`Int`',
    constraints: ['1 ≤ n ≤ 45'],
    examples: [{ input: '2', output: '2' }, { input: '3', output: '3' }],
    starterCode: `fun climbStairs(n: Int): Int {
    TODO()
}`,
    complexity: { time: 'O(n)', space: 'O(1) iterative / O(n) memoized' },
    hints: ['ways(n) = ways(n - 1) + ways(n - 2).', 'Naive recursion is exponential — memoize or iterate.'],
    solution: `fun climbStairs(n: Int): Int {
    var a = 1 // ways(0)
    var b = 1 // ways(1)
    repeat(n - 1) { val c = a + b; a = b; b = c }
    return b
}`,
    solutionExplanation: 'The recurrence is Fibonacci. Bottom-up iteration keeps only the last two values: O(n) time, O(1) space.',
    tests: [
      t('2', '2', 'climbStairs(2)', '2'),
      t('3', '3', 'climbStairs(3)', '3'),
      t('10', '89', 'climbStairs(10)', '89'),
      t('45', '1836311903', 'climbStairs(45)', '1836311903'),
    ],
  },
  {
    id: 'fast-power', moduleId: 'algorithms', title: 'Fast Modular Exponentiation', difficulty: 'Medium', category: 'Recursion',
    statement: 'Compute `(base^exp) mod m` in O(log exp) using exponentiation by squaring.',
    inputSpec: '`base: Long`, `exp: Int` (≥ 0), `mod: Long` (≥ 1)', outputSpec: '`Long`',
    constraints: ['0 ≤ exp ≤ 10⁹', '1 ≤ mod ≤ 10⁹ + 7'],
    examples: [{ input: 'base = 2, exp = 10, mod = 1_000_000_007', output: '1024' }],
    starterCode: `fun fastPow(base: Long, exp: Int, mod: Long): Long {
    TODO()
}`,
    complexity: { time: 'O(log exp)', space: 'O(log exp) recursive / O(1) iterative' },
    hints: ['x^n = (x^(n/2))² if n is even, x · x^(n-1) if odd.', 'Apply `% mod` after every multiplication to avoid overflow.'],
    solution: `fun fastPow(base: Long, exp: Int, mod: Long): Long {
    if (exp == 0) return 1 % mod
    val half = fastPow(base, exp / 2, mod)
    val sq = half * half % mod
    return if (exp % 2 == 0) sq else sq * (base % mod) % mod
}`,
    solutionExplanation: 'Divide and conquer halves the exponent each call, so there are O(log exp) multiplications. Reducing modulo after each product keeps values below mod² < 2⁶³.',
    tests: [
      t('2, 10, 1e9+7', '1024', 'fastPow(2, 10, 1_000_000_007)', '1024L'),
      t('3, 0, 7', '1', 'fastPow(3, 0, 7)', '1L'),
      t('2, 30, 1000', '824', 'fastPow(2, 30, 1000)', '824L'),
      t('7, 3, 5', '3', 'fastPow(7, 3, 5)', '3L'),
    ],
  },
]
