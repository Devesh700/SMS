"use client";

import React, { useState, useMemo } from "react";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Paper,
  Chip,
  Tab,
  Tabs,
  Autocomplete,
  CircularProgress,
  IconButton,
  Tooltip,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  InputAdornment,
} from "@mui/material";
import {
  MenuBook as BookIcon,
  Add as AddIcon,
  Edit as EditIcon,
  AssignmentReturn as LoanIcon,
  CheckCircle as ReturnIcon,
  AccessTime as TimeIcon,
  Search as SearchIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { BookDTO, BookLoanDTO, StudentDTO } from "@school-erp/shared-types";

export default function LibraryPage() {
  const [tabIndex, setTabIndex] = useState(0);
  const [openBookDialog, setOpenBookDialog] = useState(false);
  const [editingBook, setEditingBook] = useState<BookDTO | null>(null);
  const [openIssueDialog, setOpenIssueDialog] = useState(false);

  // Filters
  const [bookSearch, setBookSearch] = useState("");
  const [loanSearch, setLoanSearch] = useState("");
  const [loanStatusFilter, setLoanStatusFilter] = useState<"ALL" | "ISSUED" | "RETURNED">("ALL");

  // Form states for Add / Edit Book
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [category, setCategory] = useState("");
  const [publisher, setPublisher] = useState("");
  const [shelfLocation, setShelfLocation] = useState("");
  const [totalCopies, setTotalCopies] = useState<number>(5);

  // Form states for Issue Book
  const [selectedBook, setSelectedBook] = useState<BookDTO | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentDTO | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [dueAt, setDueAt] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  });

  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();

  const { data: booksRes, isLoading: loadingBooks } = useQuery({
    queryKey: ["books"],
    queryFn: () => apiClient<BookDTO[]>("/library/books"),
  });

  const { data: loansRes, isLoading: loadingLoans } = useQuery({
    queryKey: ["book-loans"],
    queryFn: () => apiClient<BookLoanDTO[]>("/library/loans"),
  });

  // Query students for issue modal (also load initial list when dialog opens)
  const { data: studentSearchRes, isLoading: searchingStudents } = useQuery({
    queryKey: ["library-student-search", studentSearch],
    queryFn: () =>
      apiClient<StudentDTO[]>(
        `/students?limit=25${studentSearch.trim().length > 0 ? `&search=${encodeURIComponent(studentSearch.trim())}` : ""}`
      ),
    enabled: openIssueDialog,
  });

  const books = booksRes?.data || [];
  const loans = loansRes?.data || [];
  const studentOptions = studentSearchRes?.data || [];

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        (b.author || "").toLowerCase().includes(q) ||
        (b.isbn || "").toLowerCase().includes(q) ||
        (b.category || "").toLowerCase().includes(q) ||
        (b.shelfLocation || "").toLowerCase().includes(q)
    );
  }, [books, bookSearch]);

  const filteredLoans = useMemo(() => {
    const q = loanSearch.trim().toLowerCase();
    return loans.filter((l) => {
      if (loanStatusFilter === "ISSUED" && l.returnedAt) return false;
      if (loanStatusFilter === "RETURNED" && !l.returnedAt) return false;
      if (!q) return true;
      const studentName = l.student ? `${l.student.firstName} ${l.student.lastName}`.toLowerCase() : "";
      const adm = l.student?.admissionNo?.toLowerCase() || "";
      const bookTitle = l.book?.title?.toLowerCase() || "";
      return studentName.includes(q) || adm.includes(q) || bookTitle.includes(q);
    });
  }, [loans, loanSearch, loanStatusFilter]);

  const setPresetDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDueAt(d.toISOString().split("T")[0]);
  };

  const handleOpenCreateBook = () => {
    setEditingBook(null);
    setTitle("");
    setAuthor("");
    setIsbn("");
    setCategory("");
    setPublisher("");
    setShelfLocation("");
    setTotalCopies(5);
    setOpenBookDialog(true);
  };

  const handleOpenEditBook = (book: BookDTO) => {
    setEditingBook(book);
    setTitle(book.title);
    setAuthor(book.author || "");
    setIsbn(book.isbn || "");
    setCategory(book.category || "");
    setPublisher(book.publisher || "");
    setShelfLocation(book.shelfLocation || "");
    setTotalCopies(book.totalCopies);
    setOpenBookDialog(true);
  };

  const saveBookMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title,
        author: author || null,
        isbn: isbn || null,
        category: category || null,
        publisher: publisher || null,
        shelfLocation: shelfLocation || null,
        totalCopies: Number(totalCopies),
      };
      return editingBook
        ? apiClient(`/library/books/${editingBook.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : apiClient("/library/books", {
            method: "POST",
            body: JSON.stringify(payload),
          });
    },
    onSuccess: (res: any) => {
      if (!res?.success) {
        showError(res?.error, editingBook ? "Failed to update book." : "Failed to add book to catalog.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["books"] });
      setOpenBookDialog(false);
      setEditingBook(null);
      showSuccess(editingBook ? "Book inventory updated successfully." : "New book added to library catalog.");
    },
    onError: (err: any) => {
      showError(err, editingBook ? "Failed to update book." : "Failed to add book to catalog.");
    },
  });

  const issueBookMutation = useMutation({
    mutationFn: () =>
      apiClient("/library/loans/issue", {
        method: "POST",
        body: JSON.stringify({
          bookId: selectedBook?.id,
          studentId: selectedStudent?.id,
          dueAt,
        }),
      }),
    onSuccess: (res: any) => {
      if (!res?.success) {
        showError(res?.error, "Failed to issue book copy.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["book-loans"] });
      setOpenIssueDialog(false);
      setSelectedBook(null);
      setSelectedStudent(null);
      showSuccess("Book copy issued to student successfully.");
    },
    onError: (err: any) => {
      showError(err, "Failed to issue book copy.");
    },
  });

  const returnBookMutation = useMutation({
    mutationFn: (issueId: string) =>
      apiClient("/library/loans/return", {
        method: "POST",
        body: JSON.stringify({ issueId }),
      }),
    onSuccess: (res: any) => {
      if (!res?.success) {
        showError(res?.error, "Failed to mark book returned.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["book-loans"] });
      showSuccess("Book copy marked as returned.");
    },
    onError: (err: any) => {
      showError(err, "Failed to mark book returned.");
    },
  });

  const bookColumns: Column<BookDTO>[] = [
    {
      id: "title",
      label: "Book Title",
      minWidth: 220,
      format: (val, row) => (
        <Box>
          <Typography variant="body2" fontWeight={600}>
            {val}
          </Typography>
          {(row.category || row.publisher) && (
            <Typography variant="caption" color="text.secondary">
              {[row.category, row.publisher].filter(Boolean).join(" • ")}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "author",
      label: "Author",
      minWidth: 150,
      format: (val) => val || "-",
    },
    {
      id: "isbn",
      label: "ISBN / Shelf",
      minWidth: 150,
      format: (val, row) => (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
          {val ? <Chip label={val} size="small" variant="outlined" sx={{ width: "fit-content" }} /> : <Typography variant="caption">-</Typography>}
          {row.shelfLocation && (
            <Typography variant="caption" color="text.secondary">
              Shelf: {row.shelfLocation}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "availableCopies",
      label: "Copies (Available / Total)",
      minWidth: 160,
      format: (_, row) => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" fontWeight={700} color={row.availableCopies > 0 ? "success.main" : "error.main"}>
            {row.availableCopies}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            / {row.totalCopies} total
          </Typography>
        </Box>
      ),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 180,
      format: (_, row) => (
        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, alignItems: "center" }}>
          <Tooltip title="Edit Book Details">
            <IconButton size="small" color="primary" onClick={() => handleOpenEditBook(row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            size="small"
            variant="contained"
            color="primary"
            startIcon={<LoanIcon />}
            disabled={row.availableCopies <= 0}
            onClick={() => {
              setSelectedBook(row);
              setOpenIssueDialog(true);
            }}
          >
            Issue Copy
          </Button>
        </Box>
      ),
    },
  ];

  const loanColumns: Column<BookLoanDTO>[] = [
    {
      id: "book",
      label: "Book Title",
      minWidth: 180,
      format: (_, row) => (
        <Typography variant="body2" fontWeight={600}>
          {row.book?.title || row.bookId}
        </Typography>
      ),
    },
    {
      id: "student",
      label: "Student",
      minWidth: 180,
      format: (_, row) =>
        row.student ? (
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {row.student.firstName} {row.student.lastName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Adm: {row.student.admissionNo}
            </Typography>
          </Box>
        ) : (
          row.studentId
        ),
    },
    {
      id: "issuedAt",
      label: "Issued Date",
      minWidth: 120,
      format: (val) => (val ? new Date(val).toLocaleDateString("en-IN") : "-"),
    },
    {
      id: "dueAt",
      label: "Due Date",
      minWidth: 130,
      format: (val, row) => {
        const raw = val || (row as any).dueDate;
        if (!raw) return "-";
        const isOverdue = !row.returnedAt && new Date(raw) < new Date();
        return (
          <Box>
            <Typography variant="body2" color={isOverdue ? "error.main" : "text.primary"} fontWeight={isOverdue ? 700 : 400}>
              {new Date(raw).toLocaleDateString("en-IN")}
            </Typography>
            {isOverdue && (
              <Typography variant="caption" color="error.main" fontWeight={700}>
                Overdue
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      id: "returnedAt",
      label: "Status",
      minWidth: 120,
      format: (val) => (
        <Chip
          label={val ? "RETURNED" : "ISSUED"}
          color={val ? "success" : "warning"}
          size="small"
          sx={{ fontWeight: 700 }}
        />
      ),
    },
    {
      id: "actions",
      label: "Return Action",
      align: "right",
      format: (_, row) =>
        !row.returnedAt ? (
          <Button
            size="small"
            variant="contained"
            color="success"
            startIcon={<ReturnIcon />}
            onClick={() => returnBookMutation.mutate(row.id)}
            disabled={returnBookMutation.isPending}
          >
            Mark Returned
          </Button>
        ) : (
          <Typography variant="caption" color="text.secondary">
            Returned on {new Date(row.returnedAt).toLocaleDateString("en-IN")}
          </Typography>
        ),
    },
  ];

  return (
    <DashboardLayout>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <PageHeader
          title="Library & Circulation Portal"
          subtitle="Manage catalog inventory, circulation loans, and 1-click book returns."
          actionLabel="Add New Book"
          actionIcon={<AddIcon />}
          onAction={handleOpenCreateBook}
        />

        {/* Operational Overview Cards */}
        <Grid container spacing={3}>
          <Grid item xs={12} sm={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "#eef2ff", color: "#4f46e5" }}>
                    <BookIcon fontSize="large" />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Total Book Titles
                    </Typography>
                    <Typography variant="h5" fontWeight={800}>
                      {books.length}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "#ecfdf5", color: "#059669" }}>
                    <LoanIcon fontSize="large" />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Active Loans Out
                    </Typography>
                    <Typography variant="h5" fontWeight={800}>
                      {loans.filter((l) => !l.returnedAt).length}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "#fffbeb", color: "#d97706" }}>
                    <TimeIcon fontSize="large" />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Quick Issue Loan
                    </Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      sx={{ mt: 0.5, fontWeight: 700 }}
                      onClick={() => {
                        setSelectedBook(null);
                        setSelectedStudent(null);
                        setOpenIssueDialog(true);
                      }}
                    >
                      Open Issue Form
                    </Button>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ borderRadius: 2 }}>
          <Tabs
            value={tabIndex}
            onChange={(_, val) => setTabIndex(val)}
            sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Book Catalog Inventory" icon={<BookIcon />} iconPosition="start" sx={{ fontWeight: 600 }} />
            <Tab
              label={`Circulation History (${loans.filter((l) => !l.returnedAt).length} Active)`}
              icon={<LoanIcon />}
              iconPosition="start"
              sx={{ fontWeight: 600 }}
            />
          </Tabs>

          <Box sx={{ p: 2 }}>
            {tabIndex === 0 && (
              <>
                <Box sx={{ mb: 2 }}>
                  <TextField
                    size="small"
                    placeholder="Search catalog by title, author, ISBN, category, or shelf..."
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    sx={{ width: { xs: "100%", sm: 400 } }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>
                <DataTable
                  columns={bookColumns}
                  data={filteredBooks}
                  loading={loadingBooks}
                  emptyTitle="No Books in Catalog"
                  emptyMessage="No library books match your search or inventory is empty."
                  emptyActionText="Add New Book"
                  onEmptyAction={handleOpenCreateBook}
                />
              </>
            )}
            {tabIndex === 1 && (
              <>
                <Box sx={{ mb: 2, display: "flex", gap: 2, flexWrap: "wrap" }}>
                  <TextField
                    size="small"
                    placeholder="Search loans by student, admission no, or book title..."
                    value={loanSearch}
                    onChange={(e) => setLoanSearch(e.target.value)}
                    sx={{ width: { xs: "100%", sm: 360 } }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <InputLabel>Loan Status</InputLabel>
                    <Select
                      value={loanStatusFilter}
                      label="Loan Status"
                      onChange={(e) => setLoanStatusFilter(e.target.value as any)}
                    >
                      <MenuItem value="ALL">All Loans</MenuItem>
                      <MenuItem value="ISSUED">Currently Issued</MenuItem>
                      <MenuItem value="RETURNED">Returned</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
                <DataTable
                  columns={loanColumns}
                  data={filteredLoans}
                  loading={loadingLoans}
                  emptyTitle="No Book Loans Found"
                  emptyMessage="No library circulation records match the selected filters."
                />
              </>
            )}
          </Box>
        </Paper>

        {/* Add / Edit Book Dialog */}
        <Dialog open={openBookDialog} onClose={() => setOpenBookDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>
            {editingBook ? "Edit Book Details" : "Add New Book to Inventory"}
          </DialogTitle>
          <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <TextField
              label="Book Title"
              placeholder="e.g. Fundamentals of Physics"
              fullWidth
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <TextField
                label="Author Name"
                placeholder="e.g. H.C. Verma"
                fullWidth
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
              <TextField
                label="ISBN / Barcode / Code"
                placeholder="e.g. 978-0134685991"
                fullWidth
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
              />
              <TextField
                label="Category / Subject"
                placeholder="e.g. Physics, Fiction, Reference"
                fullWidth
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
              <TextField
                label="Publisher"
                placeholder="e.g. Bharati Bhawan"
                fullWidth
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
              />
              <TextField
                label="Shelf / Rack Location"
                placeholder="e.g. Rack A-12"
                fullWidth
                value={shelfLocation}
                onChange={(e) => setShelfLocation(e.target.value)}
              />
              <TextField
                label="Total Copies"
                type="number"
                fullWidth
                inputProps={{ min: editingBook ? editingBook.totalCopies - editingBook.availableCopies : 1 }}
                helperText={
                  editingBook
                    ? `Currently issued: ${editingBook.totalCopies - editingBook.availableCopies}`
                    : undefined
                }
                value={totalCopies}
                onChange={(e) => setTotalCopies(Math.max(1, Number(e.target.value)))}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenBookDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={() => saveBookMutation.mutate()}
              disabled={!title || saveBookMutation.isPending}
            >
              {editingBook ? "Save Changes" : "Add Book"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Issue Book Dialog */}
        <Dialog open={openIssueDialog} onClose={() => setOpenIssueDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>Issue Book Copy to Student</DialogTitle>
          <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: 2 }}>
            <Autocomplete
              options={books.filter((b) => b.availableCopies > 0)}
              getOptionLabel={(opt) => `${opt.title} (${opt.availableCopies} available)`}
              value={selectedBook}
              onChange={(_, val) => setSelectedBook(val)}
              renderInput={(params) => (
                <TextField {...params} label="Select Book" placeholder="Choose book from catalog" />
              )}
            />

            <Autocomplete
              options={studentOptions}
              getOptionLabel={(opt) => `${opt.firstName} ${opt.lastName} (Adm: ${opt.admissionNo})`}
              value={selectedStudent}
              onChange={(_, val) => setSelectedStudent(val)}
              onInputChange={(_, val) => setStudentSearch(val)}
              loading={searchingStudents}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Search Student by Name or Adm No"
                  placeholder="Type name or admission no..."
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {searchingStudents ? <CircularProgress color="inherit" size={20} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />

            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: "block" }}>
                Quick Loan Duration Presets
              </Typography>
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                <Chip
                  label="14 Days (Standard)"
                  onClick={() => setPresetDays(14)}
                  color="primary"
                  variant="outlined"
                  clickable
                />
                <Chip
                  label="21 Days"
                  onClick={() => setPresetDays(21)}
                  color="default"
                  variant="outlined"
                  clickable
                />
                <Chip
                  label="30 Days (Extended)"
                  onClick={() => setPresetDays(30)}
                  color="default"
                  variant="outlined"
                  clickable
                />
              </Box>
            </Box>

            <TextField
              label="Return Due Date"
              type="date"
              fullWidth
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setOpenIssueDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={() => issueBookMutation.mutate()}
              disabled={!selectedBook || !selectedStudent || !dueAt || issueBookMutation.isPending}
              startIcon={<LoanIcon />}
            >
              {issueBookMutation.isPending ? "Issuing..." : "Confirm & Issue Book"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
