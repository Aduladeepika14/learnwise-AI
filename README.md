# LearnWise AI

## Project Overview

LearnWise AI is an AI-powered learning and assessment platform designed to make online learning and evaluation easier. It allows instructors to create courses, manage learning materials, generate questions using AI, and conduct assessments. Students can enroll in courses, access learning materials, attend assessments, and view their results.

## Features

### Admin

- View platform users.
- Manage courses and assessments.
- Monitor platform activities.

### Instructor

- Create and manage courses.
- Add topics and learning materials.
- Generate questions using Google Gemini AI.
- Review and approve generated questions.
- Create and publish assessments.
- Preview assessments.

### Student

- Register and log in.
- Browse and enroll in courses.
- Access course materials.
- Attend assessments.
- View assessment scores.

## Technologies Used

- Next.js 15
- React 19
- Prisma ORM
- PostgreSQL
- Google Gemini AI
- JWT Authentication

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd learnwise-ai
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root directory.

Add the following variables:

```env
DATABASE_URL="your_postgresql_database_url"
JWT_SECRET="your_jwt_secret"
GEMINI_API_KEY="your_gemini_api_key"
GEMINI_MODEL="your_supported_gemini_model"
```

Replace the placeholder values with your own configuration. Do not upload the `.env` file to GitHub.

### 4. Set Up the Database

```bash
npx prisma generate
npx prisma db push
```

If the project seed script is configured, run:

```bash
npm run db:seed
```

### 5. Start the Application

```bash
npm run dev
```

Open the application in your browser:

http://localhost:3001

## AI Integration

LearnWise AI uses Google Gemini AI to generate assessment questions based on learning topics. Instructors can review and approve the generated questions before using them in assessments.

## Database

PostgreSQL is used to store application data. Prisma ORM manages database operations and defines the data models.

The database stores:

- User information and roles
- Courses and topics
- Course enrollments
- Learning materials
- Assessment questions
- Assessments and student attempts
- Assessment results

## Security

- Passwords are stored as hashed values.
- JWT-based authentication is used for user sessions.
- Role-based access controls restrict features.
- Environment variables are used for sensitive configuration.

## Known Limitations

- Uploaded learning materials use local storage in the current development version.
- AI question generation requires a valid Gemini API key.
- The application requires PostgreSQL to operate.
- Some advanced reporting and analytics features are not implemented.

## Future Enhancements

- Cloud-based file storage.
- Advanced student performance analytics.
- More assessment question types.
- Improved course recommendations.
- Downloadable performance reports.

## Project Links

- GitHub Repository: [Add GitHub URL]
- Deployed Application: [Add Deployment URL]
- Demo Video: [Add Demo Video URL]

## Developer Information

- Full Name: [Your Full Name]
- Roll Number: [Your Roll Number]
- Institution: [Your Institution Name]

## AI Usage Declaration

Google Gemini AI is integrated into this project to assist instructors with assessment question generation. AI-generated questions are reviewed by instructors before being used.

## Conclusion

LearnWise AI provides a platform for managing courses, learning materials, AI-assisted question generation, and online assessments. It aims to support instructors and students through a simple and organized digital learning experience.
