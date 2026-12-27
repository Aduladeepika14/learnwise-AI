"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Course = {
  id: string;
  title: string;
  code: string;
};

type Question = {
  id: string;
  prompt: string;
  difficulty: string;
  topic: {
    name: string;
    course: {
      id: string;
      title: string;
      code: string;
    };
  };
};

export default function CreateAssessmentPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(30);
  const [passingMarks, setPassingMarks] = useState(40);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [courseResponse, questionResponse] = await Promise.all([
          fetch("/api/courses"),
          fetch("/api/questions"),
        ]);

        const courseData = await courseResponse.json();
        const questionData = await questionResponse.json();

        if (!courseResponse.ok) {
          throw new Error(courseData.error || "Could not load courses");
        }

        if (!questionResponse.ok) {
          throw new Error(questionData.error || "Could not load questions");
        }

        setCourses(courseData.courses || []);
        setQuestions(questionData.questions || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load data");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const courseQuestions = questions.filter(
    (question) => question.topic.course.id === courseId,
  );

  const totalMarks = Object.values(selected).reduce(
    (sum, marks) => sum + marks,
    0,
  );

  function toggleQuestion(questionId: string, checked: boolean) {
    setSelected((previous) => {
      const updated = { ...previous };

      if (checked) {
        updated[questionId] = 1;
      } else {
        delete updated[questionId];
      }

      return updated;
    });
  }

  async function createAssessment() {
    setError("");

    if (!title.trim()) {
      setError("Please enter an assessment title.");
      return;
    }

    if (!courseId) {
      setError("Please select a course.");
      return;
    }

    if (Object.keys(selected).length === 0) {
      setError("Please select at least one question.");
      return;
    }

    if (passingMarks <= 0 || passingMarks > totalMarks) {
      setError(
        "Passing marks must be greater than 0 and not exceed total marks.",
      );
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          courseId,
          durationMinutes: duration,
          passingMarks,
          status,
          questions: Object.entries(selected).map(([questionId, marks]) => ({
            questionId,
            marks,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create assessment");
      }

      alert("Assessment created successfully!");
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="p-8">Loading courses and questions...</main>;
  }

  return (
    <main className="max-w-4xl mx-auto p-5 md:p-8">
      <div className="panel p-6">
        <h1 className="text-2xl font-bold mb-2">Create Assessment</h1>
        <p className="text-gray-500 mb-6">
          Create an assessment using approved questions from your course.
        </p>

        {error && (
          <p className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</p>
        )}

        <div className="space-y-5">
          <div>
            <label className="block font-medium mb-2">Assessment title</label>
            <input
              className="w-full border rounded-lg p-3"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: JavaScript Unit Test"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Description</label>
            <textarea
              className="w-full border rounded-lg p-3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter assessment instructions"
              rows={3}
            />
          </div>

          <div>
            <label className="block font-medium mb-2">Select course</label>
            <select
              className="w-full border rounded-lg p-3"
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setSelected({});
              }}
            >
              <option value="">Choose a course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} ({course.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium mb-2">
                Duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                className="w-full border rounded-lg p-3"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>

            <div>
              <label className="block font-medium mb-2">Passing marks</label>
              <input
                type="number"
                min="1"
                className="w-full border rounded-lg p-3"
                value={passingMarks}
                onChange={(e) => setPassingMarks(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-2">Select questions</label>

            {!courseId ? (
              <p className="text-gray-500">
                Select a course first to see its approved questions.
              </p>
            ) : courseQuestions.length === 0 ? (
              <p className="text-gray-500">
                No approved questions are available for this course yet.
              </p>
            ) : (
              <div className="space-y-3">
                {courseQuestions.map((question) => (
                  <div key={question.id} className="border rounded-lg p-4">
                    <label className="flex gap-3 items-start">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={question.id in selected}
                        onChange={(e) =>
                          toggleQuestion(question.id, e.target.checked)
                        }
                      />

                      <span>
                        <span className="block font-medium">
                          {question.prompt}
                        </span>
                        <span className="text-sm text-gray-500">
                          {question.topic.name} · {question.difficulty}
                        </span>
                      </span>
                    </label>

                    {question.id in selected && (
                      <div className="mt-3">
                        <label className="text-sm font-medium">
                          Marks for this question
                        </label>
                        <input
                          type="number"
                          min="0.1"
                          step="0.5"
                          className="border rounded-lg p-2 ml-2 w-24"
                          value={selected[question.id]}
                          onChange={(e) =>
                            setSelected((previous) => ({
                              ...previous,
                              [question.id]: Number(e.target.value),
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-violet-50 p-4 rounded-lg">
            <p className="font-semibold">
              Selected questions: {Object.keys(selected).length}
            </p>
            <p>Total marks: {totalMarks}</p>
          </div>

          <div>
            <label className="block font-medium mb-2">Assessment status</label>
            <select
              className="w-full border rounded-lg p-3"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "DRAFT" | "PUBLISHED")
              }
            >
              <option value="DRAFT">Save as draft</option>
              <option value="PUBLISHED">Publish assessment</option>
            </select>
          </div>

          <button
            className="btn w-full"
            onClick={createAssessment}
            disabled={saving}
          >
            {saving ? "Creating..." : "Create Assessment"}
          </button>

          <button
            className="w-full border rounded-lg p-3"
            onClick={() => router.push("/dashboard")}
          >
            Cancel
          </button>
        </div>
      </div>
    </main>
  );
}
