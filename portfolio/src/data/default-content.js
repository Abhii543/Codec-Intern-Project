const repository = 'https://github.com/Abhii543/Codec-Intern-Project';

export const defaultContent = {
  profile: {
    name: 'M Abhiram',
    initials: 'MA',
    role: 'Software developer',
    headline: 'Building for the web.',
    introduction: 'I build full-stack applications with clean interfaces, practical APIs, and data that stays in sync.',
    about: 'This portfolio brings together my work across the browser, the server, and MongoDB. I use each project to practice writing clear code and building software people can use.',
    githubUrl: 'https://github.com/Abhii543',
  },
  projects: [
    {
      slug: 'portfolio',
      title: 'Developer Portfolio',
      category: 'Personal website',
      description: 'A responsive portfolio with MongoDB-backed profile and project content, plus a contact inbox that stores messages and sends email notifications.',
      stack: ['JavaScript', 'Express', 'MongoDB'],
      sourceUrl: `${repository}/tree/main/portfolio`,
    },
    {
      slug: 'todo',
      title: 'Task Manager',
      category: 'Productivity app',
      description: 'A React workspace for organizing tasks from pending through completion, with account-scoped data, filters, sorting, and pagination.',
      stack: ['React', 'Express', 'MongoDB'],
      sourceUrl: `${repository}/tree/main/todo`,
    },
  ],
  skills: [
    { name: 'HTML & CSS', category: 'Frontend' },
    { name: 'JavaScript', category: 'Frontend' },
    { name: 'React', category: 'Frontend' },
    { name: 'Node.js', category: 'Backend' },
    { name: 'Express', category: 'Backend' },
    { name: 'REST APIs', category: 'Backend' },
    { name: 'MongoDB', category: 'Data & tooling' },
    { name: 'Git & GitHub', category: 'Data & tooling' },
  ],
};
