const apiBaseUrl = 'http://localhost:8080/api/danhmucs'; 

async function getCategories() {
    try {
        const response = await fetch(`${apiBaseUrl}/getAllDanhmucs`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const categories = await response.json();
        return categories;
    } catch (error) {
        console.error('Error fetching categories:', error);
        throw error;
    }
}

async function addCategory(categoryData) {
    try {
        const response = await fetch(`${apiBaseUrl}/createDanhmuc`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}` 
            },
            body: JSON.stringify(categoryData)
        });
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const newCategory = await response.json();
        return newCategory;
    } catch (error) {
        console.error('Error adding category:', error);
        throw error;
    }
}

async function updateCategory(id, categoryData) {
    try {
        const response = await fetch(`${apiBaseUrl}/updateDanhmuc/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(categoryData)
        });
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const updatedCategory = await response.json();
        return updatedCategory;
    } catch (error) {
        console.error('Error updating category:', error);
        throw error;
    }
}

async function deleteCategory(id) {
    try {
        const response = await fetch(`${apiBaseUrl}/deleteDanhmuc/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return true;
    } catch (error) {
        console.error('Error deleting category:', error);
        throw error;
    }
}