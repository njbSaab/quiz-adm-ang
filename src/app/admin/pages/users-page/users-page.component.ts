import { BrowserInfo } from './../../../interfaces/users.interface';
// users-page.component.ts
import { ChangeDetectionStrategy, Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { UserService } from '../../../services/users.service';
import { User } from '../../../interfaces/users.interface';
import { QuizService } from '../../../services/quiz.service';
import { Quiz } from '../../../interfaces/quiz.interface';
import { UserCountService } from '../../../services/user-count.service';

@Component({
  selector: 'app-users-page',
  templateUrl: './users-page.component.html',
  styleUrls: ['./users-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPageComponent implements OnInit {
  users: User[] = [];
  selectedUser: User | null = null;
  isLoading = true;
  error: string | null = null;
  isDetailsVisible = false;
  filterUser: any[] = [];
  quizzes: Quiz[] = [];
  constructor(
    private userService: UserService,
    private cdr: ChangeDetectorRef,
    private quiz: QuizService,
    private userCountService: UserCountService  
  ) {}

  ngOnInit(): void {
    this.loadUsers();
    this.loadQuiz();
  }

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.users = [...users];
        this.isLoading = false;
        localStorage.setItem('userCount', users.length.toString());
        console.log('Combined users loaded:', this.users);
        this.cdr.markForCheck();
        const filteredCount = users.filter(user => user.browserInfo !== null).length;
        // 2. Сохраняем только длину в localStorage
        localStorage.setItem('filteredUserCount', filteredCount.toString());
        // 3. Обновляем сервис (чтобы Sidebar получил актуальное значение)
        this.userCountService.setFilteredCount(filteredCount);
      },
      error: (error) => {
        this.error = 'Failed to load users: ' + (error.message || JSON.stringify(error));
        this.isLoading = false;
        console.error('Error loading combined users:', error);
        this.cdr.markForCheck();
      },
    });
  }

  loadQuiz(): void{
    this.quiz.getQuizzes().subscribe({
      next: (quizzes) => {
        this.quizzes = quizzes;
      },
      error: (err) => {
        console.log(err);
      }
    })
  }
  viewUser(uuid: string): void {
    this.userService.getUserById(uuid).subscribe({
      next: (user) => {
        this.selectedUser = user;
        console.log('User details:', user);
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.error = 'Failed to load user details';
        console.error('Error loading user:', error);
        this.cdr.markForCheck();
      },
    });
  }

  deleteUser(uuid: string): void {
    if (confirm('Are you sure you want to delete this user?')) {
      this.userService.deleteUser(uuid).subscribe({
        next: () => {
          this.users = this.users.filter((user) => user.uuid !== uuid);
          this.selectedUser = null;
          console.log(`User with ID ${uuid} deleted`);
          this.cdr.markForCheck();
        },
        error: (error) => {
          this.error = 'Failed to delete user';
          console.error('Error deleting user:', error);
          this.cdr.markForCheck();
        },
      });
    }
  }

  closeUserDetails(): void {
    this.selectedUser = null;
    this.cdr.markForCheck();
  }

  toggleDetailsUser(id: string): void {
    if (this.selectedUser?.id === id) {
      // Если уже открыт — закрываем
      this.selectedUser = null;
      this.isDetailsVisible = false;
    } else {
      // Закрываем предыдущие, если были
      this.selectedUser = null;
      this.isDetailsVisible = false;
  
      // Пытаемся взять из кэша (если results уже загружены)
      const cachedUser = this.users.find(u => u.id === id);
      if (cachedUser?.results && cachedUser.results.length > 0) {
        this.selectedUser = cachedUser;
        this.isDetailsVisible = true;
        this.cdr.markForCheck();
      } else {
        // Если нет полных данных — загружаем с сервера
        this.isLoading = true;
        this.cdr.markForCheck();
  
        this.userService.getUserById(id).subscribe({
          next: (fullUser) => {
            this.selectedUser = fullUser;
            // Опционально: обновляем кэш
            const index = this.users.findIndex(u => u.id === id);
            if (index !== -1) {
              this.users[index] = { ...this.users[index], ...fullUser };
            }
            this.isDetailsVisible = true;
            this.isLoading = false;
            this.cdr.markForCheck();
          },
          error: (err) => {
            this.error = 'Не удалось загрузить детали пользователя';
            this.isLoading = false;
            this.cdr.markForCheck();
          }
        });
      }
    }
  }

  getQuizTitle(quizId: number | null | undefined): string {
    if (!quizId) return 'Неизвестный квиз';
    const quiz = this.quizzes.find(q => q.id === quizId);
    if (!quiz) return `Квиз #${quizId}`;
    return quiz.titleAdm || quiz.title || `Квиз #${quizId}`;
  }
}