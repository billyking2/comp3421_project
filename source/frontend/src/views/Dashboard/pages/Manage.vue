<template>
  <section class="manage-page">
    <div>
      <h1>Manage</h1>
      <p>Edit existing categories.</p>
    </div>

    <div class="manage-grid">
      <el-card shadow="never">
        <template #header>
          <div class="manage-card-heading">Categories</div>
        </template>
        <el-table
          v-loading="loadingCategories"
          :data="categories"
          row-key="category_id"
          empty-text="No categories to edit."
        >
          <el-table-column prop="name" label="Name" min-width="120" />
          <el-table-column
            prop="description"
            label="Description"
            min-width="160"
            show-overflow-tooltip
          />
          <el-table-column label="Action" width="170" fixed="right">
            <template #default="{ row }">
              <el-button size="small" @click="openCategoryEditor(row)">
                Edit
              </el-button>
              <el-button
                type="danger"
                plain
                size="small"
                @click="openDeleteDialog(row)"
              >
                Delete
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>

    <el-dialog
      v-model="categoryEditVisible"
      title="Edit category"
      width="min(480px, calc(100% - 32px))"
      :close-on-click-modal="!savingCategoryEdit"
    >
      <el-form label-position="top" @submit.prevent="saveCategoryChanges">
        <el-form-item label="Name" required>
          <el-input v-model="categoryEditForm.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="Description">
          <el-input
            v-model="categoryEditForm.description"
            type="textarea"
            :rows="3"
            maxlength="2000"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="savingCategoryEdit" @click="categoryEditVisible = false">
          Cancel
        </el-button>
        <el-button
          type="primary"
          :loading="savingCategoryEdit"
          @click="saveCategoryChanges"
        >
          Save changes
        </el-button>
      </template>
    </el-dialog>

    <DeleteConfirmDialog
      v-model="deleteDialogVisible"
      title="Delete category"
      confirm-text="Delete category"
      :loading="deletingCategory"
      @confirm="confirmDelete"
    >
      <template v-if="categoryToDelete">
        Delete <strong>{{ categoryToDelete.name }}</strong>? Books assigned to this
        category will remain, but this category will be removed from them.
      </template>
    </DeleteConfirmDialog>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import DeleteConfirmDialog from '../../../components/dashboard/DeleteConfirmDialog.vue';
import {
  deleteCategory,
  getCategoryDetails,
  updateCategory,
  type DashboardCategory,
} from '../../../services/Data';

const categories = ref<DashboardCategory[]>([]);
const loadingCategories = ref(false);
const categoryEditVisible = ref(false);
const savingCategoryEdit = ref(false);
const editingCategoryId = ref<number | null>(null);
const deleteDialogVisible = ref(false);
const deletingCategory = ref(false);
const categoryToDelete = ref<DashboardCategory | null>(null);
const categoryEditForm = reactive({ name: '', description: '' });

onMounted(() => {
  void loadCategories();
});

async function loadCategories(): Promise<void> {
  loadingCategories.value = true;
  try {
    const { data } = await getCategoryDetails();
    categories.value = data;
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to load categories.');
  } finally {
    loadingCategories.value = false;
  }
}

function openCategoryEditor(category: DashboardCategory): void {
  editingCategoryId.value = category.category_id;
  categoryEditForm.name = category.name;
  categoryEditForm.description = category.description ?? '';
  categoryEditVisible.value = true;
}

async function saveCategoryChanges(): Promise<void> {
  const categoryId = editingCategoryId.value;
  if (!categoryId) return;
  if (!categoryEditForm.name.trim()) {
    ElMessage.warning('Enter a category name.');
    return;
  }

  savingCategoryEdit.value = true;
  try {
    await updateCategory(categoryId, {
      name: categoryEditForm.name.trim(),
      description: categoryEditForm.description.trim(),
    });
    await loadCategories();
    categoryEditVisible.value = false;
    ElMessage.success('Category updated.');
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to update category. Its name may already exist.');
  } finally {
    savingCategoryEdit.value = false;
  }
}

function openDeleteDialog(category: DashboardCategory): void {
  categoryToDelete.value = category;
  deleteDialogVisible.value = true;
}

async function confirmDelete(): Promise<void> {
  const category = categoryToDelete.value;
  if (!category || deletingCategory.value) return;

  deletingCategory.value = true;
  try {
    await deleteCategory(category.category_id);
    await loadCategories();
    deleteDialogVisible.value = false;
    categoryToDelete.value = null;
    ElMessage.success('Category deleted.');
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to delete category.');
  } finally {
    deletingCategory.value = false;
  }
}
</script>
