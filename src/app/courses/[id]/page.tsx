"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function CourseDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Topics
  const [topics, setTopics] = useState<any[]>([]);
  const [canManageTopics, setCanManageTopics] = useState(false);
  const [topicName, setTopicName] = useState("");
  const [topicMessage, setTopicMessage] = useState("");
  const [savingTopic, setSavingTopic] = useState(false);

  // Materials
  const [materials, setMaterials] = useState<any[]>([]);
  const [canManageMaterials, setCanManageMaterials] = useState(false);
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialFile, setMaterialFile] = useState<File | null>(null);
  const [materialMessage, setMaterialMessage] = useState("");
  const [savingMaterial, setSavingMaterial] = useState(false);

  useEffect(() => {
    async function loadCourse() {
      try {
        const response = await fetch("/api/dashboard");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load courses");
        }

        const found = data.courses?.find((item: any) => item.id === id);

        if (!found) {
          setError("Course not found.");
          return;
        }

        setCourse(found);

        // Load topics
        const topicsResponse = await fetch(`/api/courses/${id}/topics`);
        const topicsData = await topicsResponse.json();

        if (!topicsResponse.ok) {
          throw new Error(topicsData.error || "Unable to load topics");
        }

        setTopics(topicsData.topics || []);
        setCanManageTopics(topicsData.canManageTopics === true);

        // Load materials
        const materialsResponse = await fetch(`/api/courses/${id}/materials`);
        const materialsData = await materialsResponse.json();

        if (!materialsResponse.ok) {
          throw new Error(materialsData.error || "Unable to load materials");
        }

        setMaterials(materialsData.materials || []);
        setCanManageMaterials(materialsData.canManageMaterials === true);
      } catch (err: any) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    loadCourse();
  }, [id]);

  // Add Topic
  async function addTopic() {
    if (!topicName.trim()) {
      setTopicMessage("Please enter a topic name.");
      return;
    }

    setSavingTopic(true);
    setTopicMessage("");

    try {
      const response = await fetch(`/api/courses/${id}/topics`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: topicName }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to add topic.");
      }

      setTopics((previous) => [...previous, result.topic]);
      setTopicName("");
      setTopicMessage("Topic added successfully!");
    } catch (err: any) {
      setTopicMessage(err.message || "Something went wrong.");
    } finally {
      setSavingTopic(false);
    }
  }

  // Upload Material
  async function uploadMaterial() {
    if (!materialTitle.trim()) {
      setMaterialMessage("Please enter a material title.");
      return;
    }

    if (!materialFile) {
      setMaterialMessage("Please select a file.");
      return;
    }

    setSavingMaterial(true);
    setMaterialMessage("");

    try {
      const formData = new FormData();

      formData.append("title", materialTitle);
      formData.append("description", materialDescription);
      formData.append("file", materialFile);

      const response = await fetch(`/api/courses/${id}/materials`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to upload material.");
      }

      setMaterials((previous) => [result.material, ...previous]);

      setMaterialTitle("");
      setMaterialDescription("");
      setMaterialFile(null);

      const fileInput = document.getElementById(
        "material-file",
      ) as HTMLInputElement;

      if (fileInput) {
        fileInput.value = "";
      }

      setMaterialMessage("Material uploaded successfully!");
    } catch (err: any) {
      setMaterialMessage(err.message || "Something went wrong.");
    } finally {
      setSavingMaterial(false);
    }
  }

  if (loading) {
    return <main className="p-8">Loading course...</main>;
  }

  if (error) {
    return (
      <main className="p-8">
        <p className="text-red-600">{error}</p>
        <button className="btn mt-4" onClick={() => router.back()}>
          Go Back
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6 md:p-10">
      <div className="max-w-4xl mx-auto panel p-6 md:p-8">
        <button onClick={() => router.back()} className="text-violet-700 mb-6">
          ← Back to My Courses
        </button>

        <h1 className="text-3xl font-bold">{course.title}</h1>

        <p className="text-gray-500 mt-2">{course.code}</p>

        {/* Course Description */}
        <div className="border-t mt-6 pt-6">
          <h2 className="text-xl font-semibold mb-3">Course Description</h2>

          <p className="text-gray-600">
            {course.description || "No course description available."}
          </p>
        </div>

        {/* Course Information */}
        <div className="mt-6">
          <h2 className="text-xl font-semibold mb-3">Course Information</h2>

          <p>Course: {course.title}</p>
          <p>Code: {course.code}</p>
        </div>

        {/* Course Topics */}
        <div className="border-t mt-8 pt-6">
          <h2 className="text-xl font-semibold mb-4">Course Topics</h2>

          {topics.length > 0 ? (
            <div className="space-y-3">
              {topics.map((topic) => (
                <div key={topic.id} className="border rounded-lg p-4 bg-white">
                  <span className="font-medium">{topic.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No topics added to this course yet.</p>
          )}

          {canManageTopics && (
            <div className="mt-6">
              <label className="block font-medium mb-2">Add a new topic</label>

              <input
                className="field w-full"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="Enter topic name"
              />

              <button
                className="btn mt-3"
                onClick={addTopic}
                disabled={savingTopic}
              >
                {savingTopic ? "Adding..." : "Add Topic"}
              </button>

              {topicMessage && <p className="text-sm mt-3">{topicMessage}</p>}
            </div>
          )}
        </div>

        {/* Course Materials */}
        <div className="border-t mt-8 pt-6">
          <h2 className="text-xl font-semibold mb-4">Course Materials</h2>

          {materials.length > 0 ? (
            <div className="space-y-3">
              {materials.map((material) => (
                <div
                  key={material.id}
                  className="border rounded-lg p-4 bg-white"
                >
                  <h3 className="font-semibold">{material.title}</h3>

                  {material.description && (
                    <p className="text-gray-600 text-sm mt-1">
                      {material.description}
                    </p>
                  )}

                  <p className="text-xs text-gray-500 mt-2">
                    {material.mimeType || "File"}
                  </p>

                  <a
                    href={material.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-violet-700 font-medium text-sm mt-3 inline-block"
                  >
                    View / Download Material
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No learning materials uploaded yet.</p>
          )}

          {/* Upload Form */}
          {canManageMaterials && (
            <div className="mt-6 border rounded-lg p-5 bg-white">
              <h3 className="font-semibold text-lg mb-4">
                Upload New Material
              </h3>

              <label className="block font-medium mb-2">Material Title</label>

              <input
                className="field w-full mb-4"
                value={materialTitle}
                onChange={(e) => setMaterialTitle(e.target.value)}
                placeholder="Example: HTML Notes"
              />

              <label className="block font-medium mb-2">Description</label>

              <textarea
                className="field w-full mb-4"
                value={materialDescription}
                onChange={(e) => setMaterialDescription(e.target.value)}
                placeholder="Enter material description"
                rows={3}
              />

              <label className="block font-medium mb-2">Select File</label>

              <input
                id="material-file"
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4"
                className="w-full mb-4"
                onChange={(e) => setMaterialFile(e.target.files?.[0] || null)}
              />

              <p className="text-xs text-gray-500 mb-3">
                Accepted: PDF, Word, PowerPoint and MP4. Maximum size: 20 MB.
              </p>

              <button
                className="btn"
                onClick={uploadMaterial}
                disabled={savingMaterial}
              >
                {savingMaterial ? "Uploading..." : "Upload Material"}
              </button>

              {materialMessage && (
                <p className="text-sm mt-3">{materialMessage}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
