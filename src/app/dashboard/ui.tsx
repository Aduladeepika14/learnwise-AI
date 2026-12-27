"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Users,
  ClipboardList,
  TrendingUp,
  LogOut,
  Sparkles,
  GraduationCap,
  CheckCircle2,
} from "lucide-react";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Data = {
  courses: any[];
  assessments: any[];
  attempts: any[];
  recommendations: any[];
  stats: any;
};
import UsersPanel from "./users-panel";
export default function DashboardClient({ user }: { user: User }) {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("Overview");
  const [message, setMessage] = useState("");

  const [availableCourses, setAvailableCourses] = useState<any[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [enrollingId, setEnrollingId] = useState("");

  async function loadDashboard() {
    const response = await fetch("/api/dashboard");
    const result = await response.json();

    if (response.ok) {
      setData(result);
    }
  }

  async function loadAvailableCourses() {
    if (user.role !== "STUDENT") return;

    setLoadingAvailable(true);

    try {
      const response = await fetch("/api/enrollments");
      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Unable to load available courses.");
        return;
      }

      setAvailableCourses(result.courses || []);
    } catch {
      setMessage("Unable to load available courses.");
    } finally {
      setLoadingAvailable(false);
    }
  }

  useEffect(() => {
    async function loadData() {
      try {
        await loadDashboard();

        if (user.role === "STUDENT") {
          await loadAvailableCourses();
        }
      } catch {
        setMessage("Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user.role]);

  async function enrollInCourse(courseId: string) {
    setEnrollingId(courseId);
    setMessage("");

    try {
      const response = await fetch("/api/enrollments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ courseId }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Unable to enroll in course.");
        return;
      }

      setMessage("Successfully enrolled in the course!");

      // Refresh enrolled courses and available courses
      await loadDashboard();
      await loadAvailableCourses();
    } catch {
      setMessage("Something went wrong while enrolling.");
    } finally {
      setEnrollingId("");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    location.href = "/login";
  }

  const nav =
    user.role === "ADMIN"
      ? ["Overview", "Users", "Courses", "Assessments"]
      : user.role === "INSTRUCTOR"
        ? [
            "Overview",
            "Courses",
            "AI Question Studio",
            "Assessments",
            "Performance",
          ]
        : [
            "Overview",
            "My Courses",
            "Browse Courses",
            "Assessments",
            "My Progress",
            "Recommendations",
          ];

  const stats = data?.stats || {};

  return (
    <div className="min-h-screen md:flex">
      <aside className="md:w-64 bg-[#20213f] text-white p-5 md:min-h-screen flex md:flex-col justify-between">
        <div>
          <div className="font-bold text-xl mb-9">
            ✦ LearnWise <span className="text-violet-300">AI</span>
          </div>

          <div className="text-xs uppercase tracking-widest text-white/40 mb-3">
            Workspace
          </div>

          {nav.map((n) => (
            <button
              key={n}
              onClick={() => setTab(n)}
              className={`w-full text-left px-3 py-3 rounded-xl mb-1 text-sm ${
                tab === n ? "bg-white/15" : "text-white/70 hover:bg-white/10"
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="hidden md:block">
          <div className="border-t border-white/10 pt-4 mb-3">
            <div className="font-semibold text-sm">{user.name}</div>
            <div className="text-xs text-white/50">{user.role}</div>
          </div>

          <button onClick={logout} className="text-sm text-white/70 flex gap-2">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 md:p-9 max-w-7xl">
        <header className="flex justify-between items-center mb-8">
          <div>
            <p className="text-sm text-gray-500">Workspace / {tab}</p>

            <h1 className="text-2xl md:text-3xl font-bold mt-1">
              {tab === "Overview"
                ? "Good to see you, " + user.name.split(" ")[0]
                : tab}
            </h1>
          </div>

          <div className="rounded-full bg-violet-100 text-violet-700 p-3">
            <GraduationCap />
          </div>
        </header>

        {loading ? (
          <p className="text-gray-500">Loading your workspace…</p>
        ) : (
          <>
            {message && (
              <p className="mb-4 text-sm text-emerald-700">{message}</p>
            )}

            {tab === "Overview" && (
              <>
                <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
                  {(user.role === "ADMIN"
                    ? [
                        ["Users", stats.users, Users],
                        ["Courses", stats.courses, BookOpen],
                        ["Assessments", stats.assessments, ClipboardList],
                        ["Submissions", stats.submissions, TrendingUp],
                      ]
                    : user.role === "INSTRUCTOR"
                      ? [
                          ["My courses", stats.courses, BookOpen],
                          ["Students", stats.students, Users],
                          ["Assessments", stats.assessments, ClipboardList],
                          ["Submissions", stats.submissions, TrendingUp],
                        ]
                      : [
                          ["Enrolled courses", stats.courses, BookOpen],
                          ["Assessments", stats.assessments, ClipboardList],
                          ["Completed", stats.completed, CheckCircle2],
                          [
                            "Average score",
                            `${stats.average ?? 0}%`,
                            TrendingUp,
                          ],
                        ]
                  ).map(([label, value, Icon]: any) => (
                    <div className="panel p-5" key={label}>
                      <div className="flex justify-between text-gray-500 text-sm">
                        <span>{label}</span>
                        <Icon size={19} />
                      </div>

                      <div className="text-3xl font-bold mt-4">
                        {value ?? 0}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid lg:grid-cols-3 gap-5">
                  <section className="panel p-5 lg:col-span-2">
                    <h2 className="font-bold mb-4">Your courses</h2>

                    {data?.courses?.length ? (
                      data.courses.map((c: any) => (
                        <div
                          key={c.id}
                          className="border-t py-4 flex justify-between gap-3"
                        >
                          <div>
                            <b>{c.title}</b>
                            <p className="text-sm text-gray-500 mt-1">
                              {c.code} · {c.description}
                            </p>
                          </div>

                          <span className="text-xs bg-violet-50 text-violet-700 rounded-full px-3 py-1 h-fit">
                            {c._count?.enrollments ?? "Course"}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">
                        No courses assigned yet.
                      </p>
                    )}
                  </section>

                  <section className="panel p-5">
                    <h2 className="font-bold mb-4 flex gap-2">
                      <Sparkles size={18} className="text-violet-600" />
                      Learning recommendations
                    </h2>

                    {data?.recommendations?.length ? (
                      data.recommendations.map((r: any) => (
                        <div key={r.id} className="border-t py-3">
                          <b className="text-sm">{r.topic}</b>
                          <p className="text-sm text-gray-500 mt-1">
                            {r.message}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">
                        Recommendations appear here as assessment data
                        identifies learning gaps.
                      </p>
                    )}
                  </section>
                </div>
              </>
            )}

            {(tab === "Courses" || tab === "My Courses") && (
              <section className="panel p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold">Course catalogue</h2>

                  {["ADMIN", "INSTRUCTOR"].includes(user.role) && (
                    <button
                      className="btn"
                      onClick={() => setTab("Create Course")}
                    >
                      + Create Course
                    </button>
                  )}
                </div>

                {data?.courses?.length ? (
                  data.courses.map((c: any) => (
                    <a
                      href={`/courses/${c.id}`}
                      className="block border-t py-4 hover:bg-violet-50 rounded-lg px-3 transition cursor-pointer"
                      key={c.id}
                    >
                      <b>{c.title}</b>

                      <p className="text-sm text-gray-500">
                        {c.code} · {c.description}
                      </p>

                      <span className="text-sm text-violet-700 mt-2 inline-block">
                        View course →
                      </span>
                    </a>
                  ))
                ) : (
                  <p>No courses available.</p>
                )}
              </section>
            )}

            {tab === "Browse Courses" && (
              <section className="panel p-5">
                <h2 className="font-bold text-xl mb-2">
                  Explore available courses
                </h2>

                <p className="text-sm text-gray-500 mb-5">
                  Choose a course and enroll to start learning.
                </p>

                {loadingAvailable ? (
                  <p className="text-gray-500">Loading available courses...</p>
                ) : availableCourses.length > 0 ? (
                  <div className="space-y-3">
                    {availableCourses.map((course: any) => (
                      <div
                        key={course.id}
                        className="border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div>
                          <h3 className="font-semibold">{course.title}</h3>

                          <p className="text-sm text-gray-500 mt-1">
                            {course.code}
                          </p>

                          <p className="text-sm text-gray-600 mt-2">
                            {course.description}
                          </p>

                          {course.instructor?.name && (
                            <p className="text-xs text-gray-500 mt-2">
                              Instructor: {course.instructor.name}
                            </p>
                          )}
                        </div>

                        <button
                          className="btn whitespace-nowrap"
                          onClick={() => enrollInCourse(course.id)}
                          disabled={enrollingId !== ""}
                        >
                          {enrollingId === course.id
                            ? "Enrolling..."
                            : "Enroll Now"}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">
                    You are already enrolled in all available courses.
                  </p>
                )}
              </section>
            )}

            {tab === "Create Course" && (
              <CreateCourseForm
                onDone={setMessage}
                onCancel={() => setTab("Courses")}
              />
            )}

            {tab === "Assessments" && (
              <section className="panel p-5">
                <div className="flex items-center justify-between mb-4 gap-3">
                  <h2 className="font-bold">Available assessments</h2>

                  {["ADMIN", "INSTRUCTOR"].includes(user.role) && (
                    <a
                      href="/assessment/create"
                      className="btn text-sm whitespace-nowrap"
                    >
                      + Create Assessment
                    </a>
                  )}
                </div>

                {data?.assessments?.length ? (
                  data.assessments.map((a: any) => (
                    <div
                      key={a.id}
                      className="border-t py-4 flex flex-wrap justify-between gap-3"
                    >
                      <div>
                        <b>{a.title}</b>
                        <p className="text-sm text-gray-500">
                          {a.course?.title} · {a.durationMinutes} min · Pass{" "}
                          {a.passingMarks}%
                        </p>
                      </div>

                      <a className="btn text-sm" href={`/assessment/${a.id}`}>
                        Open assessment
                      </a>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">
                    No assessments available yet.
                  </p>
                )}
              </section>
            )}

            {tab === "My Progress" && (
              <section className="panel p-5">
                <h2 className="font-bold mb-4">Assessment history</h2>

                {data?.attempts?.map((a: any) => (
                  <div
                    className="border-t py-3 flex justify-between"
                    key={a.id}
                  >
                    <span>{a.assessment.title}</span>
                    <b>{a.percentage ?? 0}%</b>
                  </div>
                ))}
              </section>
            )}

            {tab === "Recommendations" && (
              <section className="panel p-5">
                {data?.recommendations?.map((r: any) => (
                  <div className="border-b py-4" key={r.id}>
                    <b>{r.topic}</b>
                    <p className="text-gray-500 text-sm mt-1">{r.message}</p>
                  </div>
                ))}
              </section>
            )}

            {tab === "AI Question Studio" && (
              <AIStudio courses={data?.courses || []} onDone={setMessage} />
            )}

            {tab === "Performance" && (
              <section className="panel p-5">
                <h2 className="font-bold mb-4">Student performance</h2>

                {data?.attempts?.map((a: any) => (
                  <div
                    className="border-t py-3 flex justify-between"
                    key={a.id}
                  >
                    <span>
                      {a.student?.name} · {a.assessment.title}
                    </span>
                    <b>{a.percentage}%</b>
                  </div>
                ))}
              </section>
            )}

            {tab === "Users" && <UsersPanel />}
          </>
        )}

        <div className="md:hidden mt-8">
          <button onClick={logout} className="text-sm text-gray-500 flex gap-2">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </main>
    </div>
  );
}

function AIStudio({
  courses,
  onDone,
}: {
  courses: any[];
  onDone: (s: string) => void;
}) {
  const [courseId, setCourse] = useState(courses[0]?.id || "");
  const [topic, setTopic] = useState("JavaScript fundamentals");
  const [difficulty, setDifficulty] = useState("EASY");
  const [count, setCount] = useState(5);
  const [result, setResult] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  async function generate() {
    setBusy(true);

    try {
      const r = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, topic, difficulty, count }),
      });

      const d = await r.json();

      if (!r.ok) {
        onDone(d.error || "Unable to generate questions.");
        return;
      }

      setResult(d.questions);
      onDone("Generated questions are saved as pending instructor approval.");
    } catch {
      onDone("Unable to generate questions.");
    } finally {
      setBusy(false);
    }
  }

  async function approve(id: string) {
    const r = await fetch(`/api/questions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "APPROVED" }),
    });

    if (r.ok) {
      setResult((x) => x.filter((q) => q.id !== id));
    }
  }

  return (
    <section className="panel p-5">
      <h2 className="font-bold mb-4">Generate assessment questions</h2>

      <div className="grid md:grid-cols-2 gap-3">
        <select
          className="field"
          value={courseId}
          onChange={(e) => setCourse(e.target.value)}
        >
          {courses.map((c) => (
            <option value={c.id} key={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        <input
          className="field"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic"
        />

        <select
          className="field"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>

        <input
          className="field"
          type="number"
          min="1"
          max="15"
          value={count}
          onChange={(e) => setCount(+e.target.value)}
        />
      </div>

      <button
        className="btn mt-4"
        onClick={generate}
        disabled={busy || !courseId}
      >
        {busy ? "Generating…" : "✦ Generate with Gemini"}
      </button>

      {result.map((q) => (
        <div className="border-t mt-5 pt-4" key={q.id}>
          <b>{q.prompt}</b>

          <ol className="list-decimal ml-5 my-2 text-sm">
            {q.options.map((o: string, i: number) => (
              <li key={i}>{o}</li>
            ))}
          </ol>

          <p className="text-xs text-gray-500 mb-3">
            Answer: {q.correctAnswer + 1} · {q.difficulty}
          </p>

          <button className="btn text-sm" onClick={() => approve(q.id)}>
            Approve question
          </button>
        </div>
      ))}
    </section>
  );
}

function CreateCourseForm({
  onDone,
  onCancel,
}: {
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function createCourse() {
    if (!title.trim() || !code.trim() || !description.trim()) {
      onDone("Please fill in all course details.");
      return;
    }

    setBusy(true);
    onDone("");

    try {
      const response = await fetch("/api/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          code,
          description,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to create course.");
      }

      onDone("Course created successfully!");
      setTitle("");
      setCode("");
      setDescription("");
      window.location.reload();
    } catch (error: any) {
      onDone(error.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel p-5">
      <h2 className="font-bold text-xl mb-5">Create a New Course</h2>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Course Title</label>
          <input
            className="field w-full"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Example: Web Development"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Course Code</label>
          <input
            className="field w-full"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Example: WD101"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Course Description
          </label>
          <textarea
            className="field w-full min-h-28"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what students will learn..."
          />
        </div>

        <div className="flex gap-3">
          <button className="btn" onClick={createCourse} disabled={busy}>
            {busy ? "Creating..." : "Save Course"}
          </button>

          <button className="btn" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}
