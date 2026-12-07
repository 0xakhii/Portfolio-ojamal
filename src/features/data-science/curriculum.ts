export interface PythonSnippet {
  id: string;
  label: string;
  file: string;
  githubUrl: string;
  summary: string;
  code: string;
}

export interface CurriculumModule {
  id: string;
  number: string;
  name: string;
  exercises: string;
  summary: string;
  topics: string[];
  githubUrl: string;
  guideUrl: string;
}

export const PYTHON_DS_REPO = "https://github.com/0xakhii/Python-DataScience";

export const CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: "starting",
    number: "00",
    name: "Starting",
    exercises: "ex00 – ex09",
    summary:
      "Python core semantics, type inspection, CLI error handling, Morse encoder, lazy yield progress bar, and pyproject.toml packaging.",
    topics: [
      "Collections & datetime",
      "Regex text analytics",
      "Custom ft_filter + lambda",
      "yield generators",
      "ft_package (pyproject.toml)",
    ],
    githubUrl: `${PYTHON_DS_REPO}/tree/main/Starting`,
    guideUrl: `${PYTHON_DS_REPO}/blob/main/Starting/README.md`,
  },
  {
    id: "array",
    number: "01",
    name: "Array",
    exercises: "ex00 – ex05",
    summary:
      "NumPy array vectorization, BMI thresholding, 2D matrix slicing, OpenCV BGR-to-RGB image loading, zoom crops, manual transposes, and RGB channel filters.",
    topics: [
      "NumPy vector math",
      "2D slicing & transpose",
      "OpenCV BGR → RGB",
      "Zoom & rotate transforms",
      "Channel isolation (R/G/B/Invert/Grey)",
    ],
    githubUrl: `${PYTHON_DS_REPO}/tree/main/Array`,
    guideUrl: `${PYTHON_DS_REPO}/blob/main/Array/README.md`,
  },
  {
    id: "datatable",
    number: "02",
    name: "DataTable",
    exercises: "ex00 – ex03",
    summary:
      "Pandas CSV ingestion, dimension validation, time-series plotting, Gapminder K/M/B suffix normalization, inner-joined country indicators, and log-scale scatter plots.",
    topics: [
      "Pandas DataFrame I/O",
      "Time-series visualization",
      "Gapminder K/M/B parsing",
      "Inner joins across tables",
      "Log-scale GDP vs longevity",
    ],
    githubUrl: `${PYTHON_DS_REPO}/tree/main/DataTable`,
    guideUrl: `${PYTHON_DS_REPO}/blob/main/DataTable/README.md`,
  },
  {
    id: "oop",
    number: "03",
    name: "OOP",
    exercises: "ex00 – ex04",
    summary:
      "Abstract base classes (ABC), custom __str__/__repr__, @classmethod factories, diamond inheritance & C3 linearization (MRO), property() descriptors, and vectorized operator overloading.",
    topics: [
      "ABC & @abstractmethod",
      "Diamond inheritance & C3 MRO",
      "property() & @staticmethod",
      "Vector operator overloading",
      "Dot product & scalar ops",
    ],
    githubUrl: `${PYTHON_DS_REPO}/tree/main/OOP`,
    guideUrl: `${PYTHON_DS_REPO}/blob/main/OOP/README.md`,
  },
  {
    id: "dod",
    number: "04",
    name: "DOD",
    exercises: "ex00 – ex03",
    summary:
      "Variadic *args/**kwargs statistical dispatch, lexical closures with nonlocal state, parameterized decorator factories, and @dataclass field validation.",
    topics: [
      "Descriptive stats (*args/**kwargs)",
      "Closures & nonlocal state",
      "Parameterized callLimit decorators",
      "@dataclass & __post_init__",
    ],
    githubUrl: `${PYTHON_DS_REPO}/tree/main/DOD`,
    guideUrl: `${PYTHON_DS_REPO}/blob/main/DOD/README.md`,
  },
];

export const PYTHON_SNIPPETS: Record<string, PythonSnippet> = {
  life: {
    id: "life",
    label: "DataTable/ex01/aff_life.py",
    file: "DataTable/ex01/aff_life.py",
    githubUrl: `${PYTHON_DS_REPO}/blob/main/DataTable/ex01/aff_life.py`,
    summary:
      "Loads Gapminder life expectancy CSV with Pandas, validates year columns, and plots Morocco's trajectory.",
    code: `row = dataset.loc[dataset["country"] == "Morocco"].iloc[0]
year_columns = [column for column in dataset.columns if column.isdigit()]
years = [int(year) for year in year_columns]
values = row[year_columns]

plt.plot(years, values, label="Morocco")
plt.title("Life expectancy in Morocco")
plt.xlabel("Year")
plt.ylabel("Life expectancy (years)")`,
  },
  pop: {
    id: "pop",
    label: "DataTable/ex02/aff_pop.py",
    file: "DataTable/ex02/aff_pop.py",
    githubUrl: `${PYTHON_DS_REPO}/blob/main/DataTable/ex02/aff_pop.py`,
    summary:
      "Normalizes K/M/B Gapminder population suffixes into floats and compares Morocco and Algeria (1800–2050).",
    code: `def population_value(value: object) -> float:
    text = str(value).strip()
    multiplier = 1.0
    if text.endswith(("M", "m")):
        text, multiplier = text[:-1], 1_000_000.0
    elif text.endswith(("B", "b")):
        text, multiplier = text[:-1], 1_000_000_000.0
    elif text.endswith(("K", "k")):
        text, multiplier = text[:-1], 1_000.0
    return float(text) * multiplier`,
  },
  projection: {
    id: "projection",
    label: "DataTable/ex03/projection_life.py",
    file: "DataTable/ex03/projection_life.py",
    githubUrl: `${PYTHON_DS_REPO}/blob/main/DataTable/ex03/projection_life.py`,
    summary:
      "Inner-joins 1900 GDP per person and life expectancy tables on country index and renders a log-X scatter chart.",
    code: `income_values = income.set_index("country")["1900"].apply(numeric_value)
life_values = life.set_index("country")["1900"].apply(numeric_value)
points = pd.concat([income_values, life_values], axis=1, join="inner")
points.columns = ["GDP per person", "Life expectancy"]
points = points.replace([float("inf")], float("nan")).dropna()

plt.scatter(points["GDP per person"], points["Life expectancy"], alpha=0.7)
plt.xscale("log")`,
  },
  array: {
    id: "array",
    label: "Array/ex05/pimp_image.py",
    file: "Array/ex05/pimp_image.py",
    githubUrl: `${PYTHON_DS_REPO}/blob/main/Array/ex05/pimp_image.py`,
    summary:
      "Pure NumPy array channel transforms (Invert, Red, Green, Blue, Grey) preserving (H, W, 3) tensor shape.",
    code: `def ft_invert(array) -> np.ndarray:
    result = _prepare(array)
    return 255 - result

def ft_red(array) -> np.ndarray:
    result = _prepare(array)
    result[:, :, 1] = result[:, :, 1] * 0
    result[:, :, 2] = result[:, :, 2] * 0
    return result

def ft_grey(array) -> np.ndarray:
    grey = result.astype(np.float32).mean(axis=2, keepdims=True)
    return np.repeat(grey.astype(np.uint8), 3, axis=2)`,
  },
  stats: {
    id: "stats",
    label: "DOD/ex00/statistics.py",
    file: "DOD/ex00/statistics.py",
    githubUrl: `${PYTHON_DS_REPO}/blob/main/DOD/ex00/statistics.py`,
    summary:
      "Computes mean, median, linearly-interpolated 25%/75% quartiles, population variance, and std via *args/**kwargs.",
    code: `def _compute_quartile(sorted_values: list[int | float]) -> list[float]:
    length = len(sorted_values)
    quartiles = []
    for percentile in (0.25, 0.75):
        pos = percentile * (length - 1)
        low = int(pos)
        high = low + 1 if low + 1 < length else low
        frac = pos - low
        value = sorted_values[low] + frac * (sorted_values[high] - sorted_values[low])
        quartiles.append(float(value))
    return quartiles`,
  },
};
