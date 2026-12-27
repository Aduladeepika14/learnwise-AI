"use client";

import { useEffect, useState } from "react";

export default function UsersPanel() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadUsers() {
      try {
        const response = await fetch("/api/users");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Could not load users");
        }

        setUsers(data.users);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    }

    loadUsers();
  }, []);

  if (loading) {
    return <p className="p-4">Loading users...</p>;
  }

  if (error) {
    return <p className="p-4 text-red-600">{error}</p>;
  }

  return (
    <section className="panel p-5">
      <h2 className="font-bold text-xl mb-4">Platform users</h2>

      <p className="text-sm text-gray-500 mb-4">
        Total registered users: {users.length}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b">
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b">
                <td className="p-3">{user.name}</td>
                <td className="p-3">{user.email}</td>
                <td className="p-3">{user.role}</td>
                <td className="p-3">
                  <span
                    className={
                      user.active
                        ? "text-green-600 font-medium"
                        : "text-red-600 font-medium"
                    }
                  >
                    {user.active ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!users.length && <p className="text-gray-500 py-4">No users found.</p>}
      <div className="mt-8 border-t pt-6">
        <h3 className="font-bold text-lg mb-4">Create New User</h3>

        <form
          onSubmit={async (e) => {
            e.preventDefault();

            const form = e.currentTarget;
            const formData = new FormData(form);

            try {
              const response = await fetch("/api/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: formData.get("name"),
                  email: formData.get("email"),
                  password: formData.get("password"),
                  role: formData.get("role"),
                }),
              });

              const data = await response.json();

              if (!response.ok) {
                alert(data.error || "Could not create user");
                return;
              }

              alert("User created successfully!");
              form.reset();

              const refresh = await fetch("/api/users");
              const refreshedData = await refresh.json();

              if (refresh.ok) setUsers(refreshedData.users);
            } catch {
              alert("Something went wrong");
            }
          }}
          className="grid gap-4 max-w-lg"
        >
          <input
            name="name"
            placeholder="Full name"
            required
            minLength={2}
            className="border rounded-lg p-3"
          />

          <input
            name="email"
            type="email"
            placeholder="Email address"
            required
            className="border rounded-lg p-3"
          />

          <input
            name="password"
            type="password"
            placeholder="Password (minimum 8 characters)"
            required
            minLength={8}
            className="border rounded-lg p-3"
          />

          <select
            name="role"
            required
            defaultValue="STUDENT"
            className="border rounded-lg p-3"
          >
            <option value="STUDENT">Student</option>
            <option value="INSTRUCTOR">Instructor</option>
            <option value="ADMIN">Admin</option>
          </select>

          <button
            type="submit"
            className="bg-blue-600 text-white rounded-lg p-3 hover:bg-blue-700"
          >
            Create User
          </button>
        </form>
      </div>
    </section>
  );
}
